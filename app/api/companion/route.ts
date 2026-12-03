import { NextResponse } from "next/server"
import { crisisReply, te } from "@/lib/i18n/api-text"
import { createClient } from "@/lib/supabase/server"
import { FEATURE_OFF_MESSAGE, isEnabled } from "@/lib/features"
import { aiProvider, generate } from "@/lib/ai"
import { findReviewedAnswers, groundingPrompt, withContext } from "@/lib/reviewed-answers"
import { isOfficialGoal } from "@/lib/journey"
import { resolveCountry } from "@/lib/country"
import { dbErrorLocalized, upgradeRequiredResponse } from "@/lib/api-error"
import { AI_DAILY_MESSAGES, FEATURE_MIN_TIER, getEntitlement } from "@/lib/entitlements"
import {
  buildLearnerContext,
  checkRateLimit,
  detectCrisis,
  dropCrisisTurns,
  hasActiveConsent,
  sanitizeHistory,
  SYSTEM_PROMPT,
} from "@/lib/companion"

// POST /api/companion  { messages: [{ role, content }, ...], learner_id?: string }
//
// Free-text chat (Pro and above). Stateless by design: the browser holds the
// conversation, and nothing about its content is stored or logged here. Only
// (user_id, created_at) is recorded, for rate limiting. Learner data is
// added only when the owner has an active consent for that learner.
export async function POST(request: Request) {
  if (!aiProvider()) {
    return NextResponse.json({ error: await te("AI chat isn't configured yet.") }, { status: 503 })
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: await te("Please sign in again.") }, { status: 401 })
  }
  if (!(await isEnabled("ai.companion", { userId: user.id }))) return NextResponse.json({ error: await te(FEATURE_OFF_MESSAGE) }, { status: 503 })

  const entitlement = await getEntitlement(supabase, user.id)
  if (!entitlement.can("ai_companion")) {
    return upgradeRequiredResponse(await te("AI chat is part of the Pro plan."), FEATURE_MIN_TIER.ai_companion)
  }

  const body = await request.json().catch(() => null)
  const history = sanitizeHistory(body?.messages)
  if (!history) {
    return NextResponse.json({ error: await te("Invalid conversation") }, { status: 400 })
  }

  // Safety gate first: crisis messages never go to the model and don't
  // count against the user's limit.
  if (detectCrisis(history[history.length - 1].content)) {
    return NextResponse.json({ reply: await crisisReply(), crisis: true })
  }

  const { data: usage, error: usageError } = await supabase
    .from("ai_companion_usage")
    .select("created_at")
    .eq("user_id", user.id)
    .gte("created_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
  if (usageError) return dbErrorLocalized(usageError, 500)

  const limit = checkRateLimit(
    (usage ?? []).map((u) => u.created_at),
    AI_DAILY_MESSAGES[entitlement.tier],
  )
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error:
          limit.reason === "daily"
            ? await te("You've reached today's AI chat limit. It resets over the next 24 hours.")
            : await te("Please wait a minute before sending another message."),
      },
      { status: 429 },
    )
  }

  // Learner context: only with an active, current-version consent, checked
  // on every message so a withdrawal applies immediately.
  let learnerContext: string | null = null
  if (typeof body?.learner_id === "string") {
    const [{ data: events }, { data: learner }] = await Promise.all([
      supabase
        .from("ai_learner_consent_events")
        .select("action, consent_version, created_at")
        .eq("learner_id", body.learner_id)
        .eq("user_id", user.id),
      supabase.from("learner_profiles").select("id, name").eq("id", body.learner_id).eq("user_id", user.id).maybeSingle(),
    ])
    if (learner && hasActiveConsent(events ?? [])) {
      const { data: ieps } = await supabase
        .from("ieps")
        .select("iep_goals(goal_text, domain, status, approval_status, progress_logs(rating, logged_date))")
        .eq("learner_id", learner.id)
      // Approved goals only: unreviewed drafts are not sent to the AI.
      const goals = (ieps ?? []).flatMap((i) => (i.iep_goals ?? []).filter(isOfficialGoal) as Parameters<typeof buildLearnerContext>[1])
      learnerContext = buildLearnerContext(learner.name, goals)
    }
  }

  const { error: insertError } = await supabase.from("ai_companion_usage").insert({ user_id: user.id })
  if (insertError) return dbErrorLocalized(insertError, 500)

  // Ground the reply in ANDA's reviewed answers (scripts/061). The search runs in ANDA's own
  // database; only the matching approved answers are added to what the model sees.
  // Local context for the visitor's country (Vercel's country header; the IP is never read or stored).
  const country = resolveCountry(typeof body?.country === "string" ? body.country : null, request.headers)
  const reviewed = await withContext(supabase, await findReviewedAnswers(supabase, history[history.length - 1].content), country)
  const system = [SYSTEM_PROMPT, groundingPrompt(reviewed), learnerContext].filter(Boolean).join("\n\n")

  // lib/ai.ts logs only the provider status, never the conversation.
  const result = await generate({
    system,
    // Earlier crisis messages got the fixed reply; they must not reach the model now either.
    messages: dropCrisisTurns(history),
    maxTokens: 1024, // short conversational replies
  })

  if (!result.ok) {
    if (result.reason === "refused") {
      return NextResponse.json({
        reply: await te(
          "I can't help with that one. If this is about someone's safety, please contact local emergency services or find a crisis line at https://findahelpline.com.",
        ),
      })
    }
    if (result.reason === "busy") {
      // Includes the free daily AI allowance running out; it resets at midnight UTC.
      return NextResponse.json({ error: await te("AI chat is busy or has reached today's limit. Please try again later.") }, { status: 503 })
    }
    return NextResponse.json({ error: await te("AI chat is unavailable right now.") }, { status: 502 })
  }

  return NextResponse.json({
    reply: result.text || "Sorry, I don't have an answer for that.",
    remainingToday: limit.remainingToday - 1,
    usedLearnerData: Boolean(learnerContext),
    sources: reviewed.map((a, i) => ({ n: i + 1, question: a.question })),
  })
}
