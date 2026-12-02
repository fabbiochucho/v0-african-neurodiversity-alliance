import { notFound, redirect } from "next/navigation"
import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import { Navigation } from "@/components/navigation"
import { PrintButton } from "@/components/print-button"
import { DataKindBadge } from "@/components/data-kind-badge"
import { loadJourneys } from "@/lib/journey-data"
import { allGoals, summarisePerson } from "@/lib/journey"
import { progressStatus } from "@/lib/progress-status"
import { quantitativeSupported } from "@/lib/report-builder"
import { SUPPORT_PROFILE_FIELDS, type DataKind, type SupportProfile } from "@/lib/learner-records"
import { t, termsFor, type MessageKey } from "@/lib/i18n"
import { getSiteLanguage } from "@/lib/i18n/server"
import type { LearnerProfile } from "@/lib/types/iep"

const DATE_LOCALES: Record<string, string> = { en: "en-GB", fr: "fr-FR", pt: "pt-PT" }

// "Prepare for review" (brief §14): one printable pack of the person's
// profile, current goals with progress, recent records and what's next,
// to take into a school or professional review meeting.
export default async function ReviewPackPage(props: { params: Promise<{ learnerId: string }> }) {
  const params = await props.params;
  const supabase = await createClient()
  const lang = await getSiteLanguage()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect(`/auth/login?redirectTo=/journey/${params.learnerId}/review-pack`)

  const { data: learner } = await supabase.from("learner_profiles").select("*").eq("id", params.learnerId).maybeSingle()
  if (!learner) notFound()

  const [journey] = await loadJourneys(supabase, [learner as LearnerProfile])
  const terms = termsFor(learner.education_context, lang)
  const goals = allGoals(journey.input).filter((g) => g.status === "in_progress")
  const records = journey.input.records ?? []
  const profile = records.find((r) => r.record_type === "support_profile")?.fields as SupportProfile | undefined
  const recent = records.filter((r) => r.record_type !== "support_profile").slice(0, 8)
  const summary = summarisePerson(journey.input, { lang })

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main id="main-content" className="container mx-auto px-4 py-12 max-w-3xl space-y-8">
        <Link href={`/journey/${learner.id}`} className="text-primary hover:underline text-sm print:hidden">
          {t("journey.back", { name: learner.name }, lang)}
        </Link>
        <header>
          <h1 className="text-3xl font-bold">{t("journey.pack.title", { name: learner.name }, lang)}</h1>
          <p className="text-muted-foreground">
            {t("journey.pack.prepared", { date: new Date().toLocaleDateString(DATE_LOCALES[lang]), plan: terms.planShort }, lang)} {summary.headline}
          </p>
        </header>

        <section className="space-y-2">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-semibold">{t("journey.about", { name: learner.name }, lang)}</h2>
            <DataKindBadge kind="observation" lang={lang} />
          </div>
          {profile ? (
            <dl className="space-y-2 text-sm">
              {SUPPORT_PROFILE_FIELDS.filter((f) => profile[f.key]).map((f) => (
                <div key={f.key}>
                  <dt className="font-medium">{t(`journey.field.${f.key}` as MessageKey, {}, lang)}</dt>
                  <dd className="whitespace-pre-line">{profile[f.key]}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-sm text-muted-foreground">{t("journey.pack.noProfile", {}, lang)}</p>
          )}
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">{t("journey.pack.goals", {}, lang)}</h2>
          {goals.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("journey.pack.noGoals", {}, lang)}</p>
          ) : (
            goals.map((g) => {
              const s = progressStatus(g.progress_logs ?? [])
              return (
                <div key={g.id} className="rounded-lg border p-3 text-sm space-y-1">
                  <p className="font-semibold">{g.goal_text}</p>
                  <p>
                    {t(`journey.status.${s.status}` as MessageKey, {}, lang)}
                    {quantitativeSupported(g) && s.recent !== null ? ` · ${t("journey.pack.average", { n: s.recent.toFixed(1) }, lang)}` : ""}
                  </p>
                  <p className="text-muted-foreground">
                    {t(
                      "journey.pack.goalLine",
                      {
                        baseline: g.baseline ?? t("journey.pack.notRecorded", {}, lang),
                        target: g.target ?? t("journey.pack.notRecorded", {}, lang),
                      },
                      lang,
                    )}
                    {g.review_date ? ` · ${t("journey.pack.reviewBy", { date: g.review_date }, lang)}` : ""}
                  </p>
                </div>
              )
            })
          )}
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">{t("journey.pack.recent", {}, lang)}</h2>
          {recent.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("journey.nothingAdded", {}, lang)}</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {recent.map((r) => (
                <li key={r.id}>
                  <DataKindBadge kind={r.kind as DataKind} lang={lang} /> {r.title}
                  {typeof r.fields?.summary === "string" ? `: ${r.fields.summary}` : ""}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">{t("journey.pack.discuss", {}, lang)}</h2>
          <ul className="list-disc pl-5 text-sm">
            {summary.nextSteps.length === 0 ? <li>{t("journey.pack.keepGoing", {}, lang)}</li> : summary.nextSteps.map((s) => <li key={s.label}>{s.label}</li>)}
          </ul>
        </section>

        <p className="text-xs text-muted-foreground">{terms.disclaimer}</p>
        <PrintButton />
      </main>
    </div>
  )
}
