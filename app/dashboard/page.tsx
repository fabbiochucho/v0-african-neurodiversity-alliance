import { redirect } from "next/navigation"
import { after } from "next/server"
import { saveLanguage } from "@/lib/account-language"
import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import { Navigation } from "@/components/navigation"
import { PersonCard } from "@/components/person-summary"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { getEntitlement } from "@/lib/entitlements"
import { loadJourneys } from "@/lib/journey-data"
import { summarisePerson } from "@/lib/journey"
import type { LearnerProfile } from "@/lib/types/iep"
import { PendingInvites } from "@/components/support-team"
import type { SupportTeamMember } from "@/lib/support-team"
import { EmptyState } from "@/components/empty-state"
import { NeuRafikiActions } from "@/components/neurafiki-actions"
import { getSiblingAppUrl } from "@/lib/federation/config"
import { getActiveLink } from "@/lib/federation/remote"
import { neuRafikiLinks } from "@/lib/federation/contract"
import { t, type MessageKey } from "@/lib/i18n"
import { getSiteLanguage } from "@/lib/i18n/server"
import { staffRole } from "@/lib/admin"

// The unified, person-centred ANDA dashboard: one card per person being
// supported, answering "how are they doing, what are we working on, what's
// next" -- not KPI tiles.
export default async function DashboardPage() {
  const supabase = await createClient()
  const lang = await getSiteLanguage()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login?redirectTo=/dashboard")
  }
  // Remember the language for emails sent later; after the response, so the page never waits for it.
  after(() => saveLanguage(user.id, lang))

  const [{ data: profile }, { data: learners }, entitlement, { data: teamRows }] = await Promise.all([
    supabase.from("profiles").select("first_name").eq("id", user.id).maybeSingle(),
    supabase.from("learner_profiles").select("*").eq("user_id", user.id).order("created_at", { ascending: true }),
    getEntitlement(supabase, user.id),
    // RLS returns memberships of mine plus pending invites to my email
    // (and teams I own, filtered out below).
    supabase
      .from("support_team_members")
      .select("id, learner_id, learner_name, invited_email, role, permissions, status, member_user_id, invite_expires_at")
      .neq("owner_id", user.id),
  ])

  const staff = await staffRole()
  const team = (teamRows ?? []) as SupportTeamMember[]
  const invites = team.filter((m) => m.status === "pending")
  const sharedIds = team.filter((m) => m.status === "active" && m.member_user_id === user.id).map((m) => m.learner_id)
  const { data: shared } =
    sharedIds.length > 0 ? await supabase.from("learner_profiles").select("*").in("id", sharedIds) : { data: [] }

  // Memberships whose learner RLS now hides: the owner's plan has lapsed
  // (scripts/034). Access returns automatically when they renew.
  const paused = team.filter(
    (m) => m.status === "active" && m.member_user_id === user.id && !(shared ?? []).some((l) => l.id === m.learner_id),
  )

  const nrUrl = getSiblingAppUrl()
  const linked = Boolean(nrUrl && (await getActiveLink(supabase, user.id)))

  const [people, sharedPeople] = await Promise.all([
    loadJourneys(supabase, (learners ?? []) as LearnerProfile[]),
    loadJourneys(supabase, (shared ?? []) as LearnerProfile[]),
  ])

  // Shown only to people on a learner's team in the IMOYE phone app.
  const { data: imoyeLearners } = await supabase.rpc("imoye_my_learners")

  return (
    <div className="min-h-screen bg-background">
      <Navigation />

      <main id="main-content" className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="max-w-5xl mx-auto space-y-10">
          <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div>
              <h1 className="text-4xl font-bold text-balance mb-2">
                {profile?.first_name ? t("dash.welcomeName", { name: profile.first_name }, lang) : t("dash.welcome", {}, lang)}
              </h1>
              <p className="text-muted-foreground">
                {t("dash.intro", {}, lang)}
              </p>
            </div>
            <Button asChild className="bg-primary hover:bg-primary/90">
              <Link href="/iep/generate">{t("dash.addPerson", {}, lang)}</Link>
            </Button>
          </header>

          <PendingInvites invites={invites} />

          {people.length === 0 && sharedPeople.length === 0 ? (
            <EmptyState
              title={t("dashboard.empty.title", {}, lang)}
              description={t("dash.empty.text", {}, lang)}
              actions={[
                { label: t("dash.empty.profile", {}, lang), href: "/people/new" },
                { label: t("dash.empty.assessment", {}, lang), href: "/people/new?then=assessment" },
                { label: t("dash.empty.neurafiki", {}, lang), href: nrUrl ? neuRafikiLinks(nrUrl).assessment() : "/self-test", external: true },
              ]}
            />
          ) : (
            people.length > 0 && (
            <section aria-label={t("dash.people", {}, lang)} className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {people.map(({ learner, input }) => (
                <div key={learner.id} className="space-y-3">
                  <PersonCard
                    lang={lang}
                    learner={learner}
                    summary={summarisePerson(input, {
                      lang,
                      canReports: entitlement.can("reports"),
                      journeyHref: `/journey/${learner.id}#working-on`,
                    })}
                  />
                  <NeuRafikiActions
                    learnerId={learner.id}
                    goalTitle={input.ieps.flatMap((i) => i.iep_goals ?? []).find((g) => g.status === "in_progress")?.goal_text}
                    nrUrl={nrUrl}
                    linked={linked}
                    canReports={entitlement.can("reports")}
                    lang={lang}
                  />
                </div>
              ))}
            </section>
            )
          )}

          {paused.length > 0 && (
            <p role="status" className="rounded-lg border p-4 text-sm text-muted-foreground">
              {t("dash.paused", { names: paused.map((m) => m.learner_name).join(", ") }, lang)}
            </p>
          )}

          {sharedPeople.length > 0 && (
            <section aria-labelledby="shared-heading" className="space-y-4">
              <h2 id="shared-heading" className="text-2xl font-semibold">
                {t("dash.shared", {}, lang)}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {sharedPeople.map(({ learner, input }) => (
                  <PersonCard
                    key={learner.id}
                    lang={lang}
                    learner={learner}
                    summary={summarisePerson(input, { lang, journeyHref: `/journey/${learner.id}#working-on` })}
                  />
                ))}
              </div>
            </section>
          )}

          <nav aria-label={t("dash.more", {}, lang)} className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <Link href="/iep/progress" className="hover:underline">
              {t("dash.link.progress", {}, lang)}
            </Link>
            <Link href="/iep/reports" className="hover:underline">
              {t("dash.link.reports", {}, lang)}
            </Link>
            <Link href="/companion" className="hover:underline">
              {t("dash.link.companion", {}, lang)}
            </Link>
            <Link href="/screening" className="hover:underline">
              {t("dash.link.screening", {}, lang)}
            </Link>
            <Link href="/team-dashboard" className="hover:underline">
              {t("dash.link.team", {}, lang)}
            </Link>
            {imoyeLearners?.length ? (
              <Link href="/imoye/records" className="hover:underline">
                ÌMÒYE records
              </Link>
            ) : null}
            <Link href="/learners/import" className="hover:underline">
              {t("dash.link.bulk", {}, lang)}
            </Link>
            <Link href="/export" className="hover:underline">
              {t("dash.link.export", {}, lang)}
            </Link>
            <Link href="/settings/branding" className="hover:underline">
              {t("dash.link.branding", {}, lang)}
            </Link>
            <Link href="/iep/settings/subscription" className="hover:underline">
              {t("dash.link.plan", { tier: t(`iep.tier.${entitlement.tier}` as MessageKey, {}, lang) }, lang)}
            </Link>
            <Link href="/account" className="hover:underline">
              {t("dash.link.account", {}, lang)}
            </Link>
            {staff?.role && (
              <Link href="/admin" className="hover:underline">
                Admin
              </Link>
            )}
            <Link href="/people/new" className="hover:underline">
              {t("dash.link.profile", {}, lang)}
            </Link>
            <Link href="/settings/connections" className="hover:underline">
              {t("dash.link.connections", {}, lang)}
            </Link>
            <form
              action={async () => {
                "use server"
                const supabase = await createClient()
                await supabase.auth.signOut()
                redirect("/auth/login")
              }}
            >
              <button type="submit" className="hover:underline">
                {t("dash.signOut", {}, lang)}
              </button>
            </form>
          </nav>
        </div>
      </main>
    </div>
  )
}
