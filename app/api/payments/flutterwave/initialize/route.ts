import { createClient } from "@/lib/supabase/server"
import { dbErrorLocalized } from "@/lib/api-error"
import { createServiceClient } from "@/lib/supabase/service"
import { initializeFlutterwavePayment } from "@/lib/payments/flutterwave"
import { SUBSCRIPTION_TIERS } from "@/lib/constants/iep"
import { NextResponse } from "next/server"
import { te } from "@/lib/i18n/api-text"
import { appUrl as siteUrl } from "@/lib/app-url"

export async function POST(request: Request) {
  try {
    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: await te("Please sign in again.") }, { status: 401 })
    }

    const { tier } = await request.json()

    const plan = tier && Object.prototype.hasOwnProperty.call(SUBSCRIPTION_TIERS, tier)
      ? SUBSCRIPTION_TIERS[tier as keyof typeof SUBSCRIPTION_TIERS]
      : null

    if (!plan || !plan.price) {
      return NextResponse.json({ error: await te("Invalid subscription tier") }, { status: 400 })
    }

    const amount = plan.price
    const currency = "USD"

    // Get user profile for email/name
    const { data: profile } = await supabase
      .from("profiles")
      .select("email, first_name, last_name")
      .eq("id", user.id)
      .single()

    const transactionRef = `ANDA-SUB-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
    const appUrl = siteUrl(new URL(request.url).origin)

    // Create subscription record (RLS: subscriptions_insert_own allows this)
    const { data: subscription, error: subError } = await supabase
      .from("subscriptions")
      .insert({
        user_id: user.id,
        tier,
        status: "pending",
      })
      .select()
      .single()

    if (subError) {
      return dbErrorLocalized(subError)
    }

    // payment_transactions has no anon/user insert policy by design — write
    // it with the service role client instead of relaxing RLS.
    const service = createServiceClient()

    const { error: txError } = await service.from("payment_transactions").insert({
      subscription_id: subscription.id,
      transaction_id: transactionRef,
      amount,
      currency,
      status: "pending",
      purpose: "subscription",
    })

    if (txError) {
      return dbErrorLocalized(txError)
    }

    const result = await initializeFlutterwavePayment({
      tx_ref: transactionRef,
      amount,
      currency,
      payment_options: "card,mobilemoney,ussd",
      redirect_url: `${appUrl}/api/payments/flutterwave/verify`,
      meta: {
        consumer_id: user.id,
        subscription_id: subscription.id,
        purpose: "subscription",
      },
      customer: {
        email: profile?.email || user.email || "",
        name: [profile?.first_name, profile?.last_name].filter(Boolean).join(" ") || undefined,
      },
      customizations: {
        title: `ANDA ${tier} Subscription`,
        description: `${tier} tier subscription for ANDA NeuroCare`,
      },
    })

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 502 })
    }

    return NextResponse.json(
      {
        transactionRef,
        subscriptionId: subscription.id,
        paymentLink: result.link,
      },
      { status: 201 },
    )
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: await te("Something didn't save. Your information is still here. Try again.") }, { status: 500 })
  }
}
