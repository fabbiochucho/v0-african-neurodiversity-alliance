import { notFound, redirect } from "next/navigation"
import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import { Navigation } from "@/components/navigation"
import { DataKindBadge } from "@/components/data-kind-badge"
import { ExistingAssessmentForm, SupportProfileForm, VoiceForm } from "@/components/support-profile-form"
import { LocalisationForm } from "@/components/localisation-form"
import { DeleteLearner } from "@/components/delete-learner"
import { dateLocale, t, type MessageKey } from "@/lib/i18n"
import { getSiteLanguage } from "@/lib/i18n/server"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ASSESSMENT_TYPES, SUPPORT_PROFILE_FIELDS, type DataKind, type SupportProfile } from "@/lib/learner-records"


interface RecordRow {
  id: string
  kind: DataKind
  record_type: string
  title: string | null
  record_date: string | null
  author: string | null
  fields: Record<string, unknown>
  file_path: string | null
  created_at: string
}

export default async function LearnerProfilePage(
  props: {
    params: Promise<{ learnerId: string }>
    searchParams: Promise<{ add?: string }>
  }
) {
  const searchParams = await props.searchParams;
  const params = await props.params;
  const supabase = await createClient()
  const lang = await getSiteLanguage()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect(`/auth/login?redirectTo=/journey/${params.learnerId}/profile`)

  const { data: learner } = await supabase.from("learner_profiles").select("*").eq("id", params.learnerId).maybeSingle()
  if (!learner) notFound()
  const isOwner = learner.user_id === user.id
  // Team members with "add observation" may add a support profile (scripts/044); the form was owner-only.
  const { data: membership } = isOwner
    ? { data: null }
    : await supabase
        .from("support_team_members")
        .select("permissions")
        .eq("learner_id", params.learnerId)
        .eq("member_user_id", user.id)
        .eq("status", "active")
        .maybeSingle()
  const canObserve = isOwner || ((membership?.permissions ?? []) as string[]).includes("add_observation")

  const { data } = await supabase
    .from("learner_records")
    .select("id, kind, record_type, title, record_date, author, fields, file_path, created_at")
    .eq("learner_id", learner.id)
    .order("created_at", { ascending: false })
  const records = (data ?? []) as RecordRow[]

  const profiles = records.filter((r) => r.record_type === "support_profile")
  const current = profiles[0]?.fields as SupportProfile | undefined
  const voices = records.filter((r) => r.record_type === "voice")
  const others = records.filter((r) => r.record_type !== "support_profile" && r.record_type !== "voice")
  const typeLabel = (type: string) =>
    ASSESSMENT_TYPES.some((a) => a.value === type) || type === "neurafiki_assessment" || type === "neurafiki_check_in"
      ? t(`journey.type.${type}` as MessageKey, {}, lang)
      : type

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main id="main-content" className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="max-w-3xl mx-auto space-y-10">
          <header>
            <Link href={`/journey/${learner.id}`} className="text-primary hover:underline text-sm">
              {t("journey.back", { name: learner.name }, lang)}
            </Link>
            <h1 className="text-4xl font-bold mt-2">{t("journey.about", { name: learner.name }, lang)}</h1>
          </header>

          <section aria-labelledby="profile-heading" className="space-y-4">
            <div className="flex items-center gap-3">
              <h2 id="profile-heading" className="text-2xl font-semibold">
                {t("journey.profile", {}, lang)}
              </h2>
              <DataKindBadge kind="observation" lang={lang} />
            </div>
            {current ? (
              <dl className="space-y-3 text-sm">
                {SUPPORT_PROFILE_FIELDS.filter((f) => current[f.key]).map((f) => (
                  <div key={f.key}>
                    <dt className="font-medium">{t(`journey.field.${f.key}` as MessageKey, {}, lang)}</dt>
                    <dd className="whitespace-pre-line text-muted-foreground">{current[f.key]}</dd>
                  </div>
                ))}
                <p className="text-xs text-muted-foreground">
                  {t("journey.profile.version", { n: profiles.length, date: new Date(profiles[0].created_at).toLocaleDateString(dateLocale(lang)) }, lang)}
                </p>
              </dl>
            ) : (
              <p className="text-sm text-muted-foreground">{t("journey.profile.none", {}, lang)}</p>
            )}
            {canObserve && (
              <details className="rounded-lg border p-4">
                <summary className="cursor-pointer font-medium">{current ? t("journey.profile.update", {}, lang) : t("journey.profile.write", {}, lang)}</summary>
                <div className="mt-4">
                  <SupportProfileForm learnerId={learner.id} initial={current} />
                </div>
              </details>
            )}
          </section>

          <section aria-labelledby="voice-heading" className="space-y-4">
            <div className="flex items-center gap-3">
              <h2 id="voice-heading" className="text-2xl font-semibold">
                {t("journey.voice", {}, lang)}
              </h2>
              <DataKindBadge kind="observation" lang={lang} />
            </div>
            <p className="text-sm text-muted-foreground">
              {t("journey.voice.text", { name: learner.name }, lang)}
            </p>
            {voices.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("journey.nothingAdded", {}, lang)}</p>
            ) : (
              <ul className="space-y-3">
                {voices.map((r) => (
                  <li key={r.id} className="rounded-lg border p-4 text-sm">
                    <p className="whitespace-pre-line break-words">&ldquo;{String(r.fields.summary ?? "")}&rdquo;</p>
                    <p className="mt-2 text-xs text-muted-foreground">
                      {r.fields.speaker === "learner" ? learner.name : t("journey.voice.family", {}, lang)}
                      {" · "}
                      {r.record_date ?? new Date(r.created_at).toLocaleDateString(dateLocale(lang))}
                    </p>
                  </li>
                ))}
              </ul>
            )}
            {isOwner && (
              <details className="rounded-lg border p-4" open={searchParams.add === "voice"}>
                <summary className="cursor-pointer font-medium">{t("journey.voice.add", {}, lang)}</summary>
                <div className="mt-4">
                  <VoiceForm learnerId={learner.id} name={learner.name} />
                </div>
              </details>
            )}
          </section>

          {isOwner && (
            <section aria-labelledby="l10n-heading" className="space-y-3">
              <h2 id="l10n-heading" className="text-2xl font-semibold">
                {t("settings.localisation.title", {}, lang)}
              </h2>
              <LocalisationForm
                learnerId={learner.id}
                initial={{
                  country: learner.country ?? null,
                  region: learner.region ?? null,
                  language: learner.language ?? null,
                  education_context: learner.education_context ?? null,
                }}
              />
            </section>
          )}

          {isOwner && (
            <section aria-labelledby="delete-heading" className="space-y-3">
              <h2 id="delete-heading" className="text-2xl font-semibold">
                Delete this person
              </h2>
              <DeleteLearner learnerId={learner.id} name={learner.name} />
            </section>
          )}

          <section aria-labelledby="inputs-heading" className="space-y-4">
            <h2 id="inputs-heading" className="text-2xl font-semibold">
              {t("journey.inputs", {}, lang)}
            </h2>
            {others.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("journey.nothingAdded", {}, lang)}</p>
            ) : (
              others.map((r) => (
                <Card key={r.id}>
                  <CardHeader className="pb-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <DataKindBadge kind={r.kind} lang={lang} />
                      <span className="text-sm text-muted-foreground">
                        {typeLabel(r.record_type)}
                        {r.record_date ? ` · ${r.record_date}` : ""}
                        {r.author ? ` · ${r.author}` : ""}
                      </span>
                    </div>
                    {r.title && <CardTitle className="text-lg">{r.title}</CardTitle>}
                  </CardHeader>
                  <CardContent className="text-sm space-y-2">
                    {typeof r.fields.summary === "string" && <p className="whitespace-pre-line">{r.fields.summary}</p>}
                    {r.file_path && (
                      <a href={`/api/learner-records/${r.id}`} className="text-primary hover:underline">
                        {t("journey.openDoc", {}, lang)}
                      </a>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
            {isOwner && (
              <details className="rounded-lg border p-4" open={searchParams.add === "assessment"}>
                <summary className="cursor-pointer font-medium">{t("journey.addAssessment", {}, lang)}</summary>
                <div className="mt-4">
                  <ExistingAssessmentForm learnerId={learner.id} />
                </div>
              </details>
            )}
          </section>
        </div>
      </main>
    </div>
  )
}
