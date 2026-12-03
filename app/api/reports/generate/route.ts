import { createClient } from "@/lib/supabase/server"
import { dbErrorLocalized, upgradeRequiredResponse } from "@/lib/api-error"
import { FEATURE_MIN_TIER, getEntitlement } from "@/lib/entitlements"
import { generateReportContent } from "@/lib/reports-service"
import { getBranding } from "@/lib/branding"
import { isOfficialGoal } from "@/lib/journey"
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

    if (!(await getEntitlement(supabase, user.id)).can("reports")) {
      return upgradeRequiredResponse(await te("Progress reports are part of a paid plan."), FEATURE_MIN_TIER.reports)
    }

    const { learner_id, report_type, report_period } = await request.json()

    if (!learner_id || !report_type || !report_period) {
      return NextResponse.json({ error: await te("Missing required fields") }, { status: 400 })
    }

    // Get learner and IEP data
    const { data: learner } = await supabase.from("learner_profiles").select("*").eq("id", learner_id).single()

    if (!learner) {
      return NextResponse.json({ error: await te("Learner not found") }, { status: 404 })
    }

    const { data: ieps } = await supabase.from("ieps").select("*, iep_goals(*)").eq("learner_id", learner_id)

    // Reports cover the approved plan only, never unreviewed drafts.
    for (const iep of ieps ?? []) iep.iep_goals = (iep.iep_goals ?? []).filter(isOfficialGoal)

    if (!ieps || ieps.length === 0) {
      return NextResponse.json({ error: await te("No IEPs found for this learner") }, { status: 404 })
    }

    // Get progress summaries
    const { data: summaries } = await supabase
      .from("progress_summaries")
      .select("*")
      .eq("learner_id", learner_id)
      .order("week_start_date", { ascending: false })
      .limit(report_type === "monthly" ? 4 : 13)

    // Generate report content
    const branding = await getBranding(supabase, user.id)
    const reportContent = generateReportContent(learner, ieps, summaries ?? [], report_type, report_period, branding?.orgName)

    // Save report to database
    const { data: report, error } = await supabase
      .from("reports")
      .insert({
        learner_id,
        generated_by: user.id,
        report_type,
        report_period,
        content: reportContent,
      })
      .select()
      .single()

    if (error) {
      return dbErrorLocalized(error)
    }

    return NextResponse.json(report, { status: 201 })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: await te("Something didn't save. Your information is still here. Try again.") }, { status: 500 })
  }
}
