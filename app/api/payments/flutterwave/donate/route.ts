import { createServiceClient } from "@/lib/supabase/service"
import { dbErrorLocalized } from "@/lib/api-error"
import { initializeFlutterwavePayment } from "@/lib/payments/flutterwave"
import { donationSchema, tooManyPendingDonations } from "@/lib/payments/donation"
import { NextResponse } from "next/server"
import { te } from "@/lib/i18n/api-text"
import { appUrl as siteUrl } from "@/lib/app-url"

// POST /api/payments/flutterwave/donate
// Anonymous, one-off donation checkout — intentionally does NOT require
// authentication. Reuses payment_transactions with purpose = "donation"
// instead of a dedicated donations table.
export async function POST(request: Request) {
  try {
    const parsed = donationSchema.safeParse(await request.json().catch(() => null))
    if (!parsed.success) {
      return NextResponse.json({ error: "Enter an amount between 1 and 10,000 US dollars, and a valid email if you give one." }, { status: 400 })
    }
    const { amount: parsedAmount, currency, donorName, donorEmail, tierName } = parsed.data

    const transactionRef = `ANDA-DON-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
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
    })

    if (txError) {
      return dbErrorLocalized(txError)
    }

    const result = await initializeFlutterwavePayment({
      tx_ref: transactionRef,
      amount: parsedAmount,
      currency,
      payment_options: "card,mobilemoney,ussd",
      redirect_url: `${appUrl}/api/payments/flutterwave/verify`,
      meta: { purpose: "donation" },
      customer: {
        email: donorEmail || "donor@anda.example.com",
        name: donorName || "ANDA Supporter",
      },
      customizations: {
        title: tierName ? `ANDA Donation - ${tierName}` : "ANDA Donation",
        description: "One-time donation to the African Neurodiversity Alliance",
      },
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
