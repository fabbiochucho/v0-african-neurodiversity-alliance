// The money path: a payment is finalised once, a "failed" never undoes a
// success, a failed plan switch-on is retried, and a full refund ends the plan.
import { afterEach, describe, expect, it, vi } from "vitest"

type Row = Record<string, unknown>
let db: ReturnType<typeof fakeDb>

vi.mock("@/lib/supabase/service", () => ({ createServiceClient: () => db }))
vi.mock("@/lib/admin/audit", () => ({ logAdminAction: async () => {} }))

import { finalizeSuccessfulPayment, markPaymentFailed } from "@/lib/payments/flutterwave"
import { finalizeSuccessfulPaystackPayment } from "@/lib/payments/paystack"
import { refundPayment } from "@/lib/admin/refunds"

/** One payment row and one plan row, with just the query calls the code uses. */
function fakeDb(tx: Row, sub: Row) {
  const rows: Record<string, Row> = { payment_transactions: tx, subscriptions: sub }
  const state = { failPlanUpdate: false }
  return {
    state,
    from(table: string) {
      const row = rows[table]
      let patch: Row | null = null
      let hit = true
      const run = () => {
        if (patch && table === "subscriptions" && state.failPlanUpdate) return { data: null, error: { message: "db down" } }
        if (!hit) return { data: null, error: null }
        if (patch) Object.assign(row, patch)
        return { data: { ...row }, error: null }
      }
      const q = {
        update: (p: Row) => ((patch = p), q),
        select: () => q,
        eq: (col: string, v: unknown) => ((hit &&= row[col] === v), q),
        in: (col: string, vs: unknown[]) => ((hit &&= vs.includes(row[col])), q),
        maybeSingle: async () => run(),
        then: (ok: (r: unknown) => unknown, bad?: (e: unknown) => unknown) => Promise.resolve(run()).then(ok, bad),
      }
      return q
    },
  }
}

const newTx = (o: Row = {}): Row => ({ id: "tx1", purpose: "subscription", subscription_id: "sub1", amount: 4.99, currency: "USD", status: "pending", provider: "flutterwave", ...o })
const newSub = (o: Row = {}): Row => ({ id: "sub1", tier: "premium", status: "pending", flutterwave_ref: null, renewal_date: null, ...o })
const asTx = (tx: Row) => tx as { id: string; purpose: string; subscription_id: string; amount: number }
const service = () => db as never

describe.each([
  ["Flutterwave", finalizeSuccessfulPayment],
  ["Paystack", finalizeSuccessfulPaystackPayment],
])("%s: finalising a successful payment", (_name, finalize) => {
  it("marks the payment successful and switches the plan on for 30 days, once", async () => {
    const tx = newTx()
    const sub = newSub()
    db = fakeDb(tx, sub)
    expect(await finalize(service(), asTx(tx), "ref-1")).toBe(true)
    expect(tx.status).toBe("successful")
    expect(sub.status).toBe("active")
    const days = (new Date(sub.renewal_date as string).getTime() - Date.now()) / 86_400_000
    expect(Math.round(days)).toBe(30)

    // The webhook and the browser redirect both arrive: the second changes nothing.
    const firstRenewal = sub.renewal_date
    sub.renewal_date = "kept"
    expect(await finalize(service(), asTx(tx), "ref-1")).toBe(false)
    expect(sub.renewal_date).toBe("kept")
    expect(firstRenewal).not.toBe("kept")
  })

  it("lets a later success finalise a payment that first failed", async () => {
    const tx = newTx({ status: "failed" })
    const sub = newSub()
    db = fakeDb(tx, sub)
    expect(await finalize(service(), asTx(tx), "ref-1")).toBe(true)
    expect([tx.status, sub.status]).toEqual(["successful", "active"])
  })

  it("throws when the plan can't be switched on, and the retry finishes it", async () => {
    const tx = newTx()
    const sub = newSub()
    db = fakeDb(tx, sub)
    db.state.failPlanUpdate = true
    await expect(finalize(service(), asTx(tx), "ref-1")).rejects.toThrow(/plan was not switched on/)
    expect([tx.status, sub.status]).toEqual(["successful", "pending"])

    db.state.failPlanUpdate = false
    expect(await finalize(service(), asTx(tx), "ref-1")).toBe(true)
    expect(sub.status).toBe("active")
  })

  it("does not switch a refunded plan back on when the webhook is replayed", async () => {
    const tx = newTx({ status: "successful" })
    const sub = newSub({ status: "cancelled", flutterwave_ref: "ref-1" })
    db = fakeDb(tx, sub)
    expect(await finalize(service(), asTx(tx), "ref-1")).toBe(false)
    expect(sub.status).toBe("cancelled")
  })
})

describe("markPaymentFailed", () => {
  it("fails a pending payment", async () => {
    const tx = newTx()
    db = fakeDb(tx, newSub())
    expect(await markPaymentFailed(service(), "tx1", "failed", {})).toBe(true)
    expect(tx.status).toBe("failed")
  })

  it("never undoes a payment that already succeeded", async () => {
    const tx = newTx({ status: "successful" })
    db = fakeDb(tx, newSub())
    await markPaymentFailed(service(), "tx1", "failed", {})
    expect(tx.status).toBe("successful")
  })

  it.each(["pending", "ongoing", "processing", "queued"])("leaves it alone while the provider says %s", async (status) => {
    const tx = newTx()
    db = fakeDb(tx, newSub())
    expect(await markPaymentFailed(service(), "tx1", status, {})).toBe(false)
    expect(tx.status).toBe("pending")
  })
})

describe("refundPayment", () => {
  const staff = { email: "staff@example.org" } as never
  const realFetch = globalThis.fetch
  afterEach(() => {
    globalThis.fetch = realFetch
    delete process.env.FLUTTERWAVE_SECRET_KEY
  })
  const paid = () => {
    process.env.FLUTTERWAVE_SECRET_KEY = "test-key"
    globalThis.fetch = (async () => new Response(JSON.stringify({ status: "success", data: { id: 9 } }))) as unknown as typeof fetch
    const tx = newTx({ status: "successful", flutterwave_transaction_id: "ref-1", refunded_at: null })
    const sub = newSub({ status: "active", flutterwave_ref: "ref-1" })
    db = fakeDb(tx, sub)
    return { tx, sub }
  }

  it("ends the plan on a full refund", async () => {
    const { tx, sub } = paid()
    const out = await refundPayment(staff, "tx1", "", "REFUND")
    expect(out.ok).toBe(true)
    expect(tx.refund_amount).toBe(4.99)
    expect(sub.status).toBe("cancelled")
  })

  it("keeps the plan on a partial refund", async () => {
    const { tx, sub } = paid()
    await refundPayment(staff, "tx1", "1", "REFUND")
    expect(tx.refund_amount).toBe(1)
    expect(sub.status).toBe("active")
  })
})
