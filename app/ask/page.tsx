import Link from "next/link"
import { Navigation } from "@/components/navigation"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/server"
import { CRISIS_RESPONSE, detectCrisis } from "@/lib/companion"
import { headers } from "next/headers"
import { findReviewedAnswers, MAX_QUESTION_CHARS, withContext } from "@/lib/reviewed-answers"
import { AFRICAN_COUNTRIES, countryName, resolveCountry } from "@/lib/country"
import { t } from "@/lib/i18n"
import { apiText } from "@/lib/i18n/api-text"
import { getSiteLanguage } from "@/lib/i18n/server"
import { AnswerFeedback, AskExpert } from "./ask-client"

export const dynamic = "force-dynamic"
export async function generateMetadata() {
  const lang = await getSiteLanguage()
  return { title: t("ask.metaTitle", {}, lang), description: t("ask.metaDescription", {}, lang) }
}

// Free for everyone and no AI: the answers shown are exactly what people at ANDA wrote and
// approved. Sending a question to an expert needs an account so the reply can reach you.
// Local context: the country comes from ?country= (the person's choice) or Vercel's country header;
// ANDA never reads or stores the IP address. "?country=none" switches it off.
export default async function AskPage({ searchParams }: { searchParams: Promise<{ q?: string; country?: string }> }) {
  const params = await searchParams
  const lang = await getSiteLanguage()
  const q = (params.q ?? "").trim().slice(0, MAX_QUESTION_CHARS)
  const country = resolveCountry(params.country, await headers())
  const place = countryName(country)
  // Country names as shown, in the site language. `place` stays English: the directory is filtered by it.
  const regionNames = lang === "en" ? null : new Intl.DisplayNames([lang === "pt" ? "pt-PT" : lang], { type: "region" })
  const shownName = (code: string) => regionNames?.of(code) ?? AFRICAN_COUNTRIES[code]
  const shownPlace = country && place ? shownName(country) : null
  const supabase = await createClient()
  const [{ data: auth }, found, { data: services }] = await Promise.all([
    supabase.auth.getUser(),
    q ? findReviewedAnswers(supabase, q) : Promise.resolve([]),
    q && place
      ? supabase.from("resources").select("id, name, location, url").eq("country", place).eq("verified", true).eq("is_published", true).limit(3)
      : Promise.resolve({ data: [] as { id: string; name: string; location: string | null; url: string | null }[] }),
  ])
  const answers = await withContext(supabase, found, country)
  const crisis = q ? detectCrisis(q) : false

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main id="main-content" className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="max-w-3xl mx-auto space-y-8">
          <header className="space-y-2">
            <h1 className="text-4xl font-bold text-balance">{t("ask.title", {}, lang)}</h1>
            <p className="text-muted-foreground">
              {t("ask.intro", {}, lang)}
            </p>
          </header>

          <form action="/ask" method="get" className="space-y-2">
            <label htmlFor="ask-q" className="text-sm font-medium">
              {t("ask.yourQuestion", {}, lang)}
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="ask-q"
                name="q"
                type="search"
                defaultValue={q}
                maxLength={MAX_QUESTION_CHARS}
                placeholder={t("ask.placeholder", {}, lang)}
                className="flex-1 px-3 py-2 border rounded-lg bg-background"
              />
              <Button type="submit">{t("ask.search", {}, lang)}</Button>
            </div>
            <p className="text-xs text-muted-foreground">{t("ask.privacy", {}, lang)}</p>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <label htmlFor="ask-country">{t("ask.countryLabel", {}, lang)}</label>
              <select id="ask-country" name="country" defaultValue={country ?? "none"} className="px-2 py-1 border rounded-lg bg-background">
                <option value="none">{t("ask.noCountry", {}, lang)}</option>
                {Object.keys(AFRICAN_COUNTRIES)
                  .map((code) => [code, shownName(code)])
                  .sort((a, b) => a[1].localeCompare(b[1], lang))
                  .map(([code, name]) => (
                    <option key={code} value={code}>
                      {name}
                    </option>
                  ))}
              </select>
            </div>
          </form>

          {crisis && (
            <div role="alert" className="rounded-lg border-2 border-destructive/40 bg-destructive/5 p-4 text-sm whitespace-pre-wrap">
              {apiText(CRISIS_RESPONSE, lang)}
            </div>
          )}

          {q && (
            <section aria-labelledby="answers-heading" className="space-y-4">
              <h2 id="answers-heading" className="text-2xl font-semibold">
                {t(answers.length > 0 ? "ask.answersHeading" : "ask.noAnswer", {}, lang)}
              </h2>
              {answers.map((a) => (
                <article key={a.id} className="rounded-lg border p-5 space-y-3">
                  <h3 lang="en" className="text-lg font-semibold">{a.question}</h3>
                  <p lang="en" className="whitespace-pre-wrap text-sm">{a.answer}</p>
                  {(a.context ?? []).map((c) => (
                    <div key={`${c.scope}-${c.kind}`} className="rounded-lg bg-secondary p-4 text-sm space-y-1">
                      <h4 className="font-semibold">{c.kind === "local" && c.scope !== "africa" && shownPlace ? t("ask.inPlace", { place: shownPlace }, lang) : t(`ask.context.${c.kind}`, {}, lang)}</h4>
                      <p lang="en" className="whitespace-pre-wrap">{c.note}</p>
                      {c.sources && <p className="text-xs text-muted-foreground">{t("ask.sources", {}, lang)} <span lang="en">{c.sources}</span></p>}
                    </div>
                  ))}
                  {a.sources && <p className="text-xs text-muted-foreground">{t("ask.sources", {}, lang)} <span lang="en">{a.sources}</span></p>}
                  <p className="text-xs text-muted-foreground">{t(a.review_level === "clinical" ? "ask.review.clinical" : "ask.review.evidence", {}, lang)}</p>
                  <AnswerFeedback id={a.id} />
                </article>
              ))}
              {answers.length > 0 && shownPlace && (services ?? []).length > 0 && (
                <div className="rounded-lg border p-4 text-sm space-y-2">
                  <h3 className="font-semibold">{t("ask.servicesIn", { place: shownPlace }, lang)}</h3>
                  <ul className="space-y-1">
                    {(services ?? []).map((r) => (
                      <li key={r.id}>
                        {r.url ? (
                          <a href={r.url} target="_blank" rel="noopener noreferrer" className="text-primary underline">
                            {r.name}
                          </a>
                        ) : (
                          r.name
                        )}
                        {r.location && <span className="text-muted-foreground"> · {r.location}</span>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {answers.length > 0 && (
                <p role="note" className="rounded-lg border p-4 text-sm">
                  {t("ask.diagnosisNote", {}, lang)}{" "}
                  <Link href="/directory" className="text-primary underline">
                    {t("ask.openDirectory", {}, lang)}
                  </Link>
                </p>
              )}
              <div className="rounded-lg border border-primary/30 bg-primary/5 p-5 space-y-3">
                <h2 className="text-lg font-semibold">{t(answers.length > 0 ? "ask.notWhatYouNeeded" : "ask.askExpert", {}, lang)}</h2>
                {auth.user ? (
                  <AskExpert question={q} />
                ) : (
                  <p className="text-sm">
                    <Link href={`/auth/login?redirectTo=${encodeURIComponent(`/ask?q=${q}`)}`} className="text-primary underline">
                      {t("ask.signIn", {}, lang)}
                    </Link>{" "}
                    {t("ask.signInRest", {}, lang)}
                  </p>
                )}
              </div>
            </section>
          )}

          {auth.user && (
            <p className="text-sm">
              <Link href="/ask/mine" className="text-primary underline">
                {t("ask.mine", {}, lang)}
              </Link>
            </p>
          )}
        </div>
      </main>
    </div>
  )
}
