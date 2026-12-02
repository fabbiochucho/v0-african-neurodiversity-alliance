import { redirect } from "next/navigation"
import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import { Navigation } from "@/components/navigation"
import { getEntitlement } from "@/lib/entitlements"
import { isFederationEnabled } from "@/lib/federation/config"
import { NOT_A_DIAGNOSIS } from "@/lib/screening"
import { ScreeningRoster } from "./screening-roster"
import { t } from "@/lib/i18n"
import { getSiteLanguage } from "@/lib/i18n/server"

export default async function ScreeningPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login?redirectTo=/screening")

  const [entitlement, { data: learners }, { data: screenings }] = await Promise.all([
    getEntitlement(supabase, user.id),
    supabase.from("learner_profiles").select("id, name").eq("user_id", user.id).order("name"),
    supabase.from("screenings").select("id, learner_id, kind, areas, source_note, created_at").order("created_at", { ascending: false }),
  ])

  const lang = await getSiteLanguage()
  const [emptyBefore, emptyAfter] = t("roster.empty", {}, lang).split("{link}")

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main id="main-content" className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="max-w-4xl mx-auto space-y-6">
          <header>
            <h1 className="text-4xl font-bold text-balance mb-2">{t("roster.title", {}, lang)}</h1>
            <p className="text-muted-foreground">{t("roster.intro", {}, lang)}</p>
          </header>
          <p role="note" className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-sm">
            <strong>{t("roster.notDiagnosis", {}, lang)}</strong> <span lang="en">{NOT_A_DIAGNOSIS}</span>
          </p>

          {(learners ?? []).length === 0 ? (
            <p className="text-muted-foreground">
              {emptyBefore}
              <Link href="/iep/generate" className="text-primary hover:underline">
                {t("roster.addLearner", {}, lang)}
              </Link>
              {emptyAfter}
            </p>
          ) : (
            <ScreeningRoster
              learners={learners ?? []}
              screenings={screenings ?? []}
              canImportInDepth={entitlement.can("screening_in_depth") && isFederationEnabled()}
              inDepthUpsell={!entitlement.can("screening_in_depth")}
            />
          )}
        </div>
      </main>
    </div>
  )
}
