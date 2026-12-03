import { createServiceClient } from "@/lib/supabase/service"
import { dbErrorLocalized } from "@/lib/api-error"
import { initializePaystackPayment } from "@/lib/payments/paystack"
import { donationSchema, tooManyPendingDonations } from "@/lib/payments/donation"
import { NextResponse } from "next/server"
import { te } from "@/lib/i18n/api-text"
import { appUrl as siteUrl } from "@/lib/app-url"

// POST /api/payments/paystack/donate
// Anonymous, one-off donation checkout — intentionally does NOT require
// authentication. Reuses payment_transactions with purpose = "donation",
// same as the Flutterwave donate route.
export async function POST(request: Request) {
  try {
    const parsed = donationSchema.safeParse(await request.json().catch(() => null))
    if (!parsed.success) {
      return NextResponse.json({ error: "Enter an amount between 1 and 10,000 US dollars, and a valid email if you give one." }, { status: 400 })
    }
    const { amount: parsedAmount, currency, donorName, donorEmail, tierName } = parsed.data

    const transactionRef = `ANDA-PSTK-DON-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
    const appUrl = siteUrl(new URL(request.url).origin)

    const service = createServiceClient()
    if (await tooManyPendingDonations(service)) {
      return NextResponse.json({ error: "Donations are busy right now. Please try again in a few minutes." }, { status: 429 })
    }

    const { error: txError } = await service.from("payment_transactions").insert({
      subscription_id: null,
      transaction_id: transactionRef,
      amount: parsedAmount,
      currency,
      status: "pending",
      purpose: "donation",
      donor_name: donorName || null,
      donor_email: donorEmail || null,
      provider: "paystack",
    })

    if (txError) {
      return dbErrorLocalized(txError)
    }

    const result = await initializePaystackPayment({
      reference: transactionRef,
      amount: parsedAmount,
      currency,
      email: donorEmail || "donor@anda.example.com",
      callback_url: `${appUrl}/api/payments/paystack/verify`,
      metadata: { purpose: "donation", donor_name: donorName, tier_name: tierName },
    })

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 502 })
    }

    return NextResponse.json({ transactionRef, paymentLink: result.link }, { status: 201 })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: await te("Something didn't save. Your information is still here. Try again.") }, { status: 500 })
  }
}
