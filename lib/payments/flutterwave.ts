// Thin wrapper around the real Flutterwave v3 API, plus the pure matching
// logic used to reconcile a verified transaction against our own
// server-recorded payment_transactions row.

import type { createServiceClient } from "@/lib/supabase/service"
import { timingSafeEqual } from "node:crypto"
import { isTier, SUBSCRIPTION_PERIOD_DAYS } from "@/lib/entitlements"

const FLUTTERWAVE_BASE_URL = "https://api.flutterwave.com/v3"

/**
 * Constant-time comparison for the Flutterwave webhook's `verif-hash`
 * header against FLUTTERWAVE_SECRET_HASH — a plain `!==` would leak a
 * timing side-channel an attacker could use to probe the secret byte by
 * byte.
 */
export function signatureMatches(signature: string, secretHash: string): boolean {
  const a = new Uint8Array(Buffer.from(signature))
  const b = new Uint8Array(Buffer.from(secretHash))
  return a.length === b.length && timingSafeEqual(a, b)
}

export interface InitializePaymentPayload {
  tx_ref: string
  amount: number
  currency: string
  payment_options?: string
  redirect_url: string
  customer: { email: string; phonenumber?: string; name?: string }
  customizations: { title: string; description: string; logo?: string }
  meta?: Record<string, unknown>
}

export interface FlutterwaveInitializeResult {
  ok: boolean
  link?: string
  error?: string
}

/**
 * Calls Flutterwave's POST /v3/payments to create a real hosted payment
 * link. Returns ok:false (never throws) on any failure so callers can
 * surface a clean error response.
 */
export async function initializeFlutterwavePayment(
  payload: InitializePaymentPayload,
): Promise<FlutterwaveInitializeResult> {
  const secretKey = process.env.FLUTTERWAVE_SECRET_KEY

  if (!secretKey) {
    return { ok: false, error: "Flutterwave is not configured (missing FLUTTERWAVE_SECRET_KEY)" }
  }

  try {
    const response = await fetch(`${FLUTTERWAVE_BASE_URL}/payments`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    })

    const data = await response.json().catch(() => null)

    if (!response.ok || !data || data.status !== "success" || !data.data?.link) {
      return { ok: false, error: data?.message || "Failed to initialize Flutterwave payment" }
    }

    return { ok: true, link: data.data.link as string }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to reach Flutterwave" }
  }
}

export interface FlutterwaveVerifyResult {
  ok: boolean
  status?: string
  txRef?: string
  amount?: number
  currency?: string
  raw?: unknown
  error?: string
}

/**
 * Calls Flutterwave's GET /v3/transactions/{id}/verify — the only source of
 * truth for whether a transaction actually succeeded. Client-supplied query
 * params (status, transaction_id) must never be trusted on their own.
 */
export async function verifyFlutterwaveTransaction(transactionId: string): Promise<FlutterwaveVerifyResult> {
  const secretKey = process.env.FLUTTERWAVE_SECRET_KEY

  if (!secretKey) {
    return { ok: false, error: "Flutterwave is not configured (missing FLUTTERWAVE_SECRET_KEY)" }
  }

  try {
    const response = await fetch(`${FLUTTERWAVE_BASE_URL}/transactions/${transactionId}/verify`, {
      headers: { Authorization: `Bearer ${secretKey}` },
    })

    const data = await response.json().catch(() => null)

    if (!response.ok || !data || data.status !== "success" || !data.data) {
      return { ok: false, error: data?.message || "Failed to verify Flutterwave transaction" }
    }

    return {
      ok: true,
      status: data.data.status,
      txRef: data.data.tx_ref,
      amount: data.data.amount,
      currency: data.data.currency,
      raw: data.data,
    }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to reach Flutterwave" }
  }
}

export interface RecordedTransaction {
  tx_ref: string
  amount: number | null
  currency: string | null
}

export interface VerifiedTransaction {
  status?: string
  txRef?: string
  amount?: number
  currency?: string
}

/**
 * Pure matching function: does a verified Flutterwave transaction actually
 * correspond to the payment_transactions row we recorded during initialize?
 * Extracted so it can be unit tested without hitting the network or the DB.
 */
export function transactionMatchesRecord(verified: VerifiedTransaction, recorded: RecordedTransaction): boolean {
  if (!verified.txRef || !recorded.tx_ref || verified.txRef !== recorded.tx_ref) {
    return false
  }

  if (recorded.amount != null) {
    if (typeof verified.amount !== "number" || !Number.isFinite(verified.amount)) {
      return false
    }
    if (Math.abs(verified.amount - recorded.amount) > 0.01) {
      return false
    }
  }

  if (recorded.currency) {
    if (!verified.currency || verified.currency.toUpperCase() !== recorded.currency.toUpperCase()) {
      return false
    }
  }

  return true
}

/**
 * Shared success path for both the webhook and the /verify redirect: flips
 * a payment_transactions row from pending -> successful (only if it's still
 * pending — a racing/retried caller that finds it already finalized must
 * not re-run this) and, for a subscription purchase, activates the
 * subscription. Returns whether this call was the one that finalized it.
 */
export async function finalizeSuccessfulPayment(
  service: ReturnType<typeof createServiceClient>,
  recordedTx: { id: string; purpose: string | null; subscription_id: string | null; amount: number | null },
  flutterwaveTransactionId: string,
): Promise<boolean> {
  return finalizePayment(service, recordedTx, flutterwaveTransactionId, {
    flutterwave_transaction_id: flutterwaveTransactionId,
  })
}

/**
 * Both providers' success path. Marks the payment successful (from pending,
 * or from failed: a charge can fail and then go through on a retry) and
 * switches the plan on. Throws if either write fails, so the webhook answers
 * 500 and the provider sends it again; the retry finishes whatever is missing.
 * Returns whether this call changed anything.
 */
export async function finalizePayment(
  service: ReturnType<typeof createServiceClient>,
  recordedTx: { id: string; purpose: string | null; subscription_id: string | null; amount: number | null },
  reference: string,
  txPatch: Record<string, string>,
): Promise<boolean> {
  const { data: finalized, error } = await service
    .from("payment_transactions")
    .update({ status: "successful", ...txPatch })
    .eq("id", recordedTx.id)
    .in("status", ["pending", "failed"])
    .select()
    .maybeSingle()
  if (error) throw new Error(`Payment ${recordedTx.id} was not recorded: ${error.message}`)

  if (recordedTx.purpose !== "subscription" || !recordedTx.subscription_id) return Boolean(finalized)

  const { data: sub, error: readError } = await service
    .from("subscriptions")
    .select("tier, flutterwave_ref")
    .eq("id", recordedTx.subscription_id)
    .maybeSingle()
  if (readError) throw new Error(`Plan ${recordedTx.subscription_id} could not be read: ${readError.message}`)

  // The payment was already recorded and this plan already carries its
  // reference: an earlier call did all of it (also true after a refund ended
  // the plan, so a replayed webhook can't switch it back on).
  if (!finalized && sub?.flutterwave_ref === reference) return false

  // Institutional is billed yearly; premium/pro monthly.
  const periodDays = isTier(sub?.tier) ? SUBSCRIPTION_PERIOD_DAYS[sub.tier] : 30
  const { error: subError } = await service
    .from("subscriptions")
    .update({
      status: "active",
      flutterwave_ref: reference,
      amount_paid: recordedTx.amount,
      payment_date: new Date().toISOString(),
      renewal_date: new Date(Date.now() + periodDays * 24 * 60 * 60 * 1000).toISOString(),
    })
    .eq("id", recordedTx.subscription_id)
  if (subError) throw new Error(`Payment ${recordedTx.id} succeeded but the plan was not switched on: ${subError.message}`)

  return true
}

/** Provider states that mean the charge is still going through (mobile money, USSD, bank transfer). */
const IN_PROGRESS = new Set(["pending", "ongoing", "processing", "queued"])

/**
 * Records a failed attempt, only on a payment that is still pending: a late
 * or repeated "failed" must never undo one that succeeded. Does nothing, and
 * returns false, while the provider says the charge is still in progress.
 */
export async function markPaymentFailed(
  service: ReturnType<typeof createServiceClient>,
  txId: string,
  providerStatus: unknown,
  txPatch: Record<string, string>,
): Promise<boolean> {
  if (IN_PROGRESS.has(String(providerStatus))) return false
  await service
    .from("payment_transactions")
    .update({ status: "failed", ...txPatch })
    .eq("id", txId)
    .eq("status", "pending")
  return true
}
