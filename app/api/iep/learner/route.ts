import { createClient } from "@/lib/supabase/server"
import { dbErrorLocalized, upgradeRequiredResponse } from "@/lib/api-error"
import { getEntitlement, nextTier } from "@/lib/entitlements"
import { NextResponse } from "next/server"
import { te } from "@/lib/i18n/api-text"

export async function POST(request: Request) {
  try {
    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: await te("Please sign in again.") }, { status: 401 })
    }

    const { name, age, gender, country, diagnosis_domains } = await request.json()

    const entitlement = await getEntitlement(supabase, user.id)
    const { count, error: countError } = await supabase
      .from("learner_profiles")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)

    if (countError) {
      return dbErrorLocalized(countError)
    }

    if ((count ?? 0) >= entitlement.learnerLimit) {
      return upgradeRequiredResponse(
        entitlement.learnerLimit === 1
          ? await te("Your plan allows 1 learner profile. Upgrade to add more.")
          : await te("Your plan allows {n} learner profiles. Upgrade to add more.", { n: entitlement.learnerLimit }),
        nextTier(entitlement.tier),
      )
    }

    const { data, error } = await supabase
      .from("learner_profiles")
      .insert({
        user_id: user.id,
        name,
        age,
        gender,
        country,
        diagnosis_domains: diagnosis_domains || [],
      })
      .select()
      .single()

    if (error) {
      return dbErrorLocalized(error)
    }

    return NextResponse.json(data, { status: 201 })
  } catch (err) {
    return NextResponse.json({ error: await te("Something didn't save. Your information is still here. Try again.") }, { status: 500 })
  }
}

export async function GET() {
  try {
    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: await te("Please sign in again.") }, { status: 401 })
    }

    const { data, error } = await supabase
      .from("learner_profiles")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })

    if (error) {
      return dbErrorLocalized(error)
    }

    return NextResponse.json(data)
  } catch (err) {
    return NextResponse.json({ error: await te("Something didn't save. Your information is still here. Try again.") }, { status: 500 })
  }
}
