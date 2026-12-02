import { notFound, redirect } from "next/navigation"
import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import { Navigation } from "@/components/navigation"
import { GoalCheckIn } from "@/components/goal-check-in"
import { SummaryCards } from "@/components/person-summary"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Icons } from "@/lib/icons"
import { getEntitlement } from "@/lib/entitlements"
import { loadJourneys } from "@/lib/journey-data"
import { allGoals, buildTimeline, goalTrend, summarisePerson } from "@/lib/journey"
import type { LearnerProfile } from "@/lib/types/iep"
import { MembershipNote, TeamManager } from "@/components/support-team"
import { WhatChanged } from "@/components/what-changed"
import { UpgradePrompt } from "@/components/upgrade-prompt"
import { FEATURE_MIN_TIER } from "@/lib/entitlements"
import type { SupportTeamMember } from "@/lib/support-team"
import { logAudit } from "@/lib/audit"
import { t, termsFor, type MessageKey } from "@/lib/i18n"
import { getSiteLanguage } from "@/lib/i18n/server"
import { NeuRafikiActions } from "@/components/neurafiki-actions"
import { getActiveLink } from "@/lib/federation/remote"
import { getSiblingAppUrl } from "@/lib/federation/config"
import { MicroLog } from "@/components/micro-log"
import { progressStatus } from "@/lib/progress-status"

const DATE_LOCALES: Record<string, string> = { en: "en-GB", fr: "fr-FR", pt: "pt-PT" }

function formatDate(iso: string, lang: string) {
  return new Date(iso).toLocaleDateString(DATE_LOCALES[lang], { year: "numeric", month: "short", day: "numeric" })
}

export default async function JourneyPage(props: { params: Promise<{ learnerId: string }> }) {
  const params = await props.params;
  const supabase = await createClient()
  const lang = await getSiteLanguage()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect(`/auth/login?redirectTo=/journey/${params.learnerId}`)
  }

  // RLS limits this to people the caller is allowed to see.
  const { data: learner } = await supabase.from("learner_profiles").select("*").eq("id", params.learnerId).maybeSingle()
  if (!learner) notFound()

  const isOwner = learner.user_id === user.id
  // Record views by anyone other than the owner (e.g. support-team members).
  if (!isOwner) await logAudit({ actorId: user.id, ownerId: learner.user_id, learnerId: learner.id, action: "view", resource: "journey page" })
  const [[journey], entitlement, { data: teamRows }] = await Promise.all([
    loadJourneys(supabase, [learner as LearnerProfile]),
    getEntitlement(supabase, user.id),
    // Owner: the whole team. Member: just their own membership (RLS).
    supabase
      .from("support_team_members")
      .select("id, learner_id, learner_name, invited_email, role, permissions, status, member_user_id, invite_expires_at")
      .eq("learner_id", learner.id),
  ])
  const team = (teamRows ?? []) as SupportTeamMember[]
  const myMembership = isOwner ? null : team.find((m) => m.member_user_id === user.id && m.status === "active")
  const myPerms = myMembership?.permissions ?? []
  const can = (p: string) => isOwner || myPerms.includes(p as never)
  const canMarkAchieved = can("manage_plan") || can("approve")

  const summary = summarisePerson(journey.input, {
    canReports: isOwner && entitlement.can("reports"),
    journeyHref: "#working-on",
    lang,
  })
  const goals = allGoals(journey.input)
  const active = goals.filter((g) => g.status === "in_progress")
  const timeline = buildTimeline(journey.input, lang)
  const [noActiveBefore, noActiveAfter] = t("journey.noActive", {}, lang).split("{link}")

  return (
    <div className="min-h-screen bg-background">
      <Navigation />

      <main id="main-content" className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="max-w-5xl mx-auto space-y-12">
          <header>
            <Link href="/dashboard" className="inline-flex items-center gap-2 text-primary hover:underline mb-4">
              <Icons.ArrowLeft className="h-4 w-4" />
              {t("journey.dashboard", {}, lang)}
            </Link>
            <h1 className="text-4xl font-bold text-balance mb-2">{t("journey.title", { name: learner.name }, lang)}</h1>
            <p className="text-lg text-muted-foreground">{summary.headline}</p>
            {myMembership && <MembershipNote name={learner.name} role={myMembership.role} permissions={myPerms} />}
            {isOwner && (
              <Link href={`/iep/generate?learner=${learner.id}`} className="inline-block mt-3 text-sm font-medium text-primary hover:underline">
                {t("journey.addGoals", {}, lang)}
              </Link>
            )}
            <Link href={`/journey/${learner.id}/profile`} className="inline-block mt-3 ml-4 text-sm font-medium text-primary hover:underline">
              {t("journey.profileLink", {}, lang)}
            </Link>
            <Link href={`/plan/${learner.id}`} className="inline-block mt-3 ml-4 text-sm font-medium text-primary hover:underline">
              {t("plan.fullPlan", { plan: termsFor(learner.education_context, lang).planShort }, lang)}
            </Link>
          </header>

          <NeuRafikiActions
            learnerId={learner.id}
            goalTitle={active[0]?.goal_text}
            nrUrl={getSiblingAppUrl()}
            linked={Boolean(await getActiveLink(supabase, user.id))}
            canReports={isOwner ? entitlement.can("reports") : can("generate_report")}
            lang={lang}
          />

          <SummaryCards summary={summary} lang={lang} />

          {can("log_progress") && active.length > 0 && (
            <section aria-labelledby="today-heading" className="space-y-3">
              <h2 id="today-heading" className="text-2xl font-semibold">
                {t("journey.today", {}, lang)}
              </h2>
              <MicroLog
                goals={active.map((g) => ({ id: g.id, goal_text: g.goal_text }))}
                loggedToday={active
                  .filter((g) => (g.progress_logs ?? []).some((l) => l.logged_date === new Date().toISOString().slice(0, 10)))
                  .map((g) => g.id)}
              />
            </section>
          )}

          <nav aria-label={t("journey.reports", {}, lang)} className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <span className="font-medium">{t("journey.reportsColon", {}, lang)}</span>
            <Link href={`/journey/${learner.id}/report?kind=weekly`} className="text-primary hover:underline">
              {t("journey.report.weekly", {}, lang)}
            </Link>
            <Link href={`/journey/${learner.id}/report?kind=monthly`} className="text-primary hover:underline">
              {t("journey.report.monthly", {}, lang)}
            </Link>
            <Link href={`/journey/${learner.id}/report?kind=quarterly`} className="text-primary hover:underline">
              {t("journey.report.quarterly", {}, lang)}
            </Link>
            <Link href={`/journey/${learner.id}/report?kind=changes`} className="text-primary hover:underline">
              {t("journey.report.changes", {}, lang)}
            </Link>
          </nav>

          <section id="working-on" aria-labelledby="working-on-heading" className="space-y-4 scroll-mt-24">
            <h2 id="working-on-heading" className="text-2xl font-semibold">
              {t("journey.workingOn", {}, lang)}
            </h2>
            {active.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center text-muted-foreground">
                  {noActiveBefore}
                  <Link href="/iep/generate" className="text-primary hover:underline">
                    {t("journey.createPlan", {}, lang)}
                  </Link>
                  {noActiveAfter}
                </CardContent>
              </Card>
            ) : (
              active.map((goal) => {
                const trend = goalTrend(goal)
                const status = progressStatus(goal.progress_logs ?? [])
                return (
                  <Card key={goal.id}>
                    <CardHeader>
                      <div className="flex flex-wrap items-center gap-2">
                        {goal.domain && (
                          <Badge variant="secondary" className="capitalize">
                            {goal.domain}
                          </Badge>
                        )}
                        {/* Plain words, neutral styling: no red/green (brief §21). */}
                        <span className="rounded-full border px-2 py-0.5 text-xs font-medium" title={t(`journey.statusRule.${status.status}` as MessageKey, {}, lang)}>
                          {t(`journey.status.${status.status}` as MessageKey, {}, lang)}
                        </span>
                        <span className="text-sm text-muted-foreground">
                          {trend.count === 0
                            ? t("journey.noCheckins", {}, lang)
                            : trend.count === 1
                              ? t("journey.checkinsOne", {}, lang)
                              : t("journey.checkinsMany", { n: trend.count }, lang)}
                        </span>
                      </div>
                      <CardTitle className="text-lg">{goal.goal_text}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {(goal.baseline || goal.target || goal.measurement) && (
                        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                          <div>
                            <dt className="text-muted-foreground">{t("journey.startedFrom", {}, lang)}</dt>
                            <dd>{goal.baseline || t("journey.notRecorded", {}, lang)}</dd>
                          </div>
                          <div>
                            <dt className="text-muted-foreground">{t("journey.aimingFor", {}, lang)}</dt>
                            <dd>{goal.target || t("journey.notRecorded", {}, lang)}</dd>
                          </div>
                          <div>
                            <dt className="text-muted-foreground">{t("journey.measuredBy", {}, lang)}</dt>
                            <dd>{goal.measurement || t("journey.checkins", {}, lang)}</dd>
                          </div>
                        </dl>
                      )}
                      {can("log_progress") && <GoalCheckIn goalId={goal.id} canMarkAchieved={canMarkAchieved} />}
                    </CardContent>
                  </Card>
                )
              })
            )}
          </section>

          <section aria-labelledby="changed-heading" className="space-y-4">
            <h2 id="changed-heading" className="text-2xl font-semibold">
              {t("journey.whatChanged", {}, lang)}
            </h2>
            <WhatChanged learnerId={learner.id} snapshots={journey.input.summaries} canSave={isOwner} />
          </section>

          {isOwner && (
            <section aria-labelledby="team-heading" className="space-y-4">
              <h2 id="team-heading" className="text-2xl font-semibold">
                {t("journey.team", {}, lang)}
              </h2>
              {entitlement.can("support_team") ? (
                <TeamManager
                  learnerId={learner.id}
                  members={team}
                  emailConfigured={Boolean(process.env.RESEND_API_KEY)}
                  learnerAge={learner.age ?? null}
                />
              ) : (
                <UpgradePrompt
                  message={t("journey.teamUpgrade", { name: learner.name }, lang)}
                  requiredTier={FEATURE_MIN_TIER.support_team}
                />
              )}
            </section>
          )}

          <section aria-labelledby="timeline-heading" className="space-y-4">
            <h2 id="timeline-heading" className="text-2xl font-semibold">
              {t("journey.timeline", {}, lang)}
            </h2>
            {timeline.length === 0 ? (
              <p className="text-muted-foreground">{t("journey.timelineEmpty", {}, lang)}</p>
            ) : (
              <ol className="relative border-l border-border ml-2 space-y-6">
                {timeline.map((event) => (
                  <li key={event.id} className="ml-6">
                    <span
                      aria-hidden="true"
                      className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full border-2 border-background bg-primary"
                    />
                    <p className="text-xs text-muted-foreground">
                      <time dateTime={event.date}>{formatDate(event.date, lang)}</time> · {t(`journey.tl.${event.kind}` as MessageKey, {}, lang)}
                    </p>
                    <p className="font-medium">{event.title}</p>
                    {event.detail && <p className="text-sm text-muted-foreground whitespace-pre-line">{event.detail}</p>}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </main>
    </div>
  )
}
