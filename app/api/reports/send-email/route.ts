import { createClient } from "@/lib/supabase/server"
import { t } from "@/lib/i18n"
import { getSiteLanguage } from "@/lib/i18n/server"
import { generateEmailHTML } from "@/lib/reports-service"
import { upgradeRequiredResponse } from "@/lib/api-error"
import { FEATURE_MIN_TIER, getEntitlement } from "@/lib/entitlements"
import type { Report } from "@/lib/types/iep"
import { NextResponse } from "next/server"
import { te } from "@/lib/i18n/api-text"
import { Resend } from "resend"
import { getBranding, type Branding } from "@/lib/branding"
import { z } from "zod"
import { logAudit, recentAuditCount } from "@/lib/audit"

const bodySchema = z.object({ report_id: z.string().uuid(), recipient_email: z.string().trim().email().max(254) })
const REPORT_EMAILED = "report emailed"
const MAX_REPORT_EMAILS_PER_DAY = 20

export async function POST(request: Request) {
  try {
    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: await te("Please sign in again.") }, { status: 401 })
    }

    if (!(await getEntitlement(supabase, user.id)).can("email_reports")) {
      return upgradeRequiredResponse(await te("Emailing reports is part of the Pro plan."), FEATURE_MIN_TIER.email_reports)
    }

    const parsed = bodySchema.safeParse(await request.json().catch(() => null))
    if (!parsed.success) {
      return NextResponse.json({ error: "Choose a report and enter one valid email address." }, { status: 400 })
    }
    const { report_id, recipient_email } = parsed.data

    // The email comes from ANDA's address, so cap how many one account can send.
    if ((await recentAuditCount(user.id, REPORT_EMAILED)) >= MAX_REPORT_EMAILS_PER_DAY) {
      return NextResponse.json({ error: "You've reached today's limit for emailing reports. Try again tomorrow." }, { status: 429 })
    }

    // Get report
    const { data: report } = await supabase.from("reports").select("*").eq("id", report_id).single()

    if (!report) {
      return NextResponse.json({ error: await te("Report not found") }, { status: 404 })
    }

    // Send email (integrate with email service)
    const branding = await getBranding(supabase, user.id)
    const emailSent = await sendReportEmail(recipient_email, report, user.email || "", branding)

    if (!emailSent) {
      return NextResponse.json({ error: await te("Failed to send email") }, { status: 500 })
    }
    await logAudit({ actorId: user.id, action: "export", resource: REPORT_EMAILED, learnerId: report.learner_id })

    // Update report status
    await supabase
      .from("reports")
      .update({ email_sent: true, email_sent_at: new Date().toISOString() })
      .eq("id", report_id)

    return NextResponse.json({ message: "Report sent successfully" })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: await te("Something didn't save. Your information is still here. Try again.") }, { status: 500 })
  }
}

async function sendReportEmail(
  recipientEmail: string,
  report: Report,
  senderEmail: string,
  branding: Branding | null,
): Promise<boolean> {
  try {
    const apiKey = process.env.RESEND_API_KEY

    if (!apiKey) {
      console.error("Email send error: RESEND_API_KEY is not configured")
      return false
    }

    const resend = new Resend(apiKey)
    const lang = await getSiteLanguage()

    const { error } = await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL || "ANDA <noreply@anda.becomechange.institute>",
      to: recipientEmail,
      replyTo: senderEmail || undefined,
      subject: t("email.report.subject", {}, lang),
      html: generateEmailHTML(report, branding, lang),
    })

    if (error) {
      console.error("Email send error:", error)
      return false
    }

    return true
  } catch (err) {
    console.error("Email send error:", err)
    return false
  }
}
