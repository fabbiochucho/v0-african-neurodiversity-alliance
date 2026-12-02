import { notFound, redirect } from "next/navigation"
import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import { Navigation } from "@/components/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { CONSENT_FIELDS, CONSENT_VERSION, hasActiveConsent } from "@/lib/companion"
import { aiProvider } from "@/lib/ai"
import { ConsentButtons } from "./consent-buttons"
import { t, type MessageKey } from "@/lib/i18n"
import { getSiteLanguage } from "@/lib/i18n/server"

const DATE_LOCALES: Record<string, string> = { en: "en-GB", fr: "fr-FR", pt: "pt-PT" }

export default async function CompanionConsentPage(props: { params: Promise<{ learnerId: string }> }) {
  const params = await props.params;
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect(`/auth/login?redirectTo=/companion/consent/${params.learnerId}`)

  // Only the learner's owner can decide about sharing their data.
  const { data: learner } = await supabase
    .from("learner_profiles")
    .select("id, name")
    .eq("id", params.learnerId)
    .eq("user_id", user.id)
    .maybeSingle()
  if (!learner) notFound()

  const { data: events } = await supabase
    .from("ai_learner_consent_events")
    .select("action, consent_version, created_at")
    .eq("learner_id", learner.id)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })

  const active = hasActiveConsent(events ?? [])
  const latest = events?.[0]
  const lang = await getSiteLanguage()
  // Same provider the consent wording in lib/companion.ts names.
  const provider = aiProvider() ?? "cloudflare"
  const [recipientBefore, recipientAfter] = t("companion.consent.recipientWhen", {}, lang).split("{recipient}")

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main id="main-content" className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="max-w-2xl mx-auto space-y-6">
          <Link href="/companion" className="text-primary hover:underline text-sm">
            {t("companion.consent.back", {}, lang)}
          </Link>
          <h1 className="text-3xl font-bold text-balance">{t("companion.consent.title", { name: learner.name }, lang)}</h1>
          <p className="text-sm">
            {t("companion.consent.status", {}, lang)}{" "}
            <strong>{active ? t("companion.consent.on", {}, lang) : t("companion.consent.off", {}, lang)}</strong>
            {latest && (
              <span className="text-muted-foreground">
                {" "}
                (
                {t(
                  latest.action === "granted" ? "companion.consent.lastAgreed" : "companion.consent.lastWithdrawn",
                  { date: new Date(latest.created_at).toLocaleString(DATE_LOCALES[lang]) },
                  lang,
                )}
                {latest.action === "granted" && latest.consent_version !== CONSENT_VERSION
                  ? t("companion.consent.wordingChanged", {}, lang)
                  : ""}
                )
              </span>
            )}
          </p>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">{t("companion.consent.whatIsSent", {}, lang)}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <ul className="list-disc pl-5 space-y-1">
                {CONSENT_FIELDS.map((f, i) => (
                  <li key={f}>{t(`companion.consent.sent.${i}` as MessageKey, {}, lang)}</li>
                ))}
              </ul>
              <p>
                <strong>{t("companion.consent.neverSent", {}, lang)}</strong> {t("companion.consent.notSharedList", {}, lang)}
              </p>
              <p>
                <strong>{t("companion.consent.whoReceives", {}, lang)}</strong> {recipientBefore}
                {t(`companion.consent.recipient.${provider}`, {}, lang)}
                {recipientAfter}
              </p>
              <p>
                <strong>{t("companion.consent.why", {}, lang)}</strong> {t("companion.consent.whyText", {}, lang)}
              </p>
              <p>
                <strong>{t("companion.consent.storage", {}, lang)}</strong> {t(`companion.consent.storage.${provider}`, {}, lang)}
              </p>
              <p>
                <strong>{t("companion.consent.withdrawing", {}, lang)}</strong> {t("companion.consent.withdrawText", {}, lang)}
              </p>
              <p className="text-xs text-muted-foreground">
                {t("companion.consent.version", { version: CONSENT_VERSION }, lang)}
                {lang !== "en" && <> {t("companion.consent.translationNote", {}, lang)}</>}
              </p>
            </CardContent>
          </Card>

          <ConsentButtons learnerId={learner.id} active={active} />
        </div>
      </main>
    </div>
  )
}
