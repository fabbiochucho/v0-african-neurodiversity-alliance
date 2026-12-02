import Link from "next/link"
import { Navigation } from "@/components/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { AlertTriangle, CheckCircle2, CircleHelp, CircleMinus, CircleSlash, ExternalLink, ShieldAlert } from "lucide-react"
import { RATINGS, REVIEWED_ON, SECTIONS, type Rating } from "@/lib/what-works"
import { t, type MessageKey } from "@/lib/i18n"
import { getSiteLanguage } from "@/lib/i18n/server"

export const metadata = {
  title: "What Works | ANDA",
  description:
    "What the research says about learning support, exercise, sleep, nutrition, gut health, supplements and natural therapies for autistic people and people with ADHD and dyslexia.",
}

// Each rating has its own icon and label so it never relies on colour alone.
const RATING_STYLE: Record<Rating, { icon: typeof CheckCircle2; className: string }> = {
  strong: { icon: CheckCircle2, className: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200" },
  good: { icon: CheckCircle2, className: "bg-teal-100 text-teal-900 dark:bg-teal-950 dark:text-teal-200" },
  mixed: { icon: CircleMinus, className: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200" },
  uncertain: { icon: CircleHelp, className: "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200" },
  "not-supported": { icon: CircleSlash, className: "bg-orange-100 text-orange-900 dark:bg-orange-950 dark:text-orange-200" },
  dangerous: { icon: ShieldAlert, className: "bg-destructive/10 text-destructive" },
}

function RatingPill({ rating, lang }: { rating: Rating; lang: string }) {
  const { icon: Icon, className } = RATING_STYLE[rating]
  return (
    <span lang={lang} className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${className}`}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {t(`works.rating.${rating}` as MessageKey, {}, lang)}
    </span>
  )
}

const DATE_LOCALES: Record<string, string> = { en: "en-GB", fr: "fr-FR", pt: "pt-PT" }

export default async function WhatWorksPage() {
  const lang = await getSiteLanguage()
  // REVIEWED_ON is "Month YYYY" in English; show the month in the site language.
  const reviewed = new Date(`1 ${REVIEWED_ON}`)
  const reviewedOn = Number.isNaN(reviewed.getTime())
    ? REVIEWED_ON
    : reviewed.toLocaleDateString(DATE_LOCALES[lang], { month: "long", year: "numeric" })
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main id="main-content">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <header className="max-w-3xl mb-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-primary mb-2">{t("works.eyebrow", {}, lang)}</p>
          <h1 className="text-4xl font-bold text-balance mb-4">{t("works.title", {}, lang)}</h1>
          <p className="text-lg text-muted-foreground text-pretty">
            {t("works.intro", { date: reviewedOn }, lang)}
          </p>
        </header>

        <div className="max-w-3xl mb-10 rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100 flex gap-3">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-sm">
            {t("works.disclaimer", {}, lang)}
          </p>
        </div>

        <section aria-labelledby="key-heading" className="mb-10">
          <h2 id="key-heading" className="sr-only">
            {t("works.keyHeading", {}, lang)}
          </h2>
          <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(Object.keys(RATINGS) as Rating[]).map((r) => (
              <div key={r} className="flex flex-col gap-1">
                <dt>
                  <RatingPill rating={r} lang={lang} />
                </dt>
                <dd className="text-sm text-muted-foreground">{t(`works.ratingText.${r}` as MessageKey, {}, lang)}</dd>
              </div>
            ))}
          </dl>
        </section>

        <nav aria-label={t("works.topics", {}, lang)} className="mb-12 flex flex-wrap gap-2">
          {SECTIONS.map((s) => (
            <a key={s.id} href={`#${s.id}`} lang="en" className="rounded-full border px-3 py-1.5 text-sm hover:border-primary hover:text-primary">
              {s.title}
            </a>
          ))}
        </nav>

        {/* The evidence entries are reviewed in English (lib/what-works.ts), so they stay in English. */}
        <div className="space-y-14" lang="en">
          {SECTIONS.map((section) => (
            <section key={section.id} id={section.id} aria-labelledby={`${section.id}-heading`} className="scroll-mt-24">
              <h2 id={`${section.id}-heading`} className="text-2xl font-semibold mb-2">
                {section.title}
              </h2>
              <p className="text-muted-foreground mb-6 max-w-3xl">{section.intro}</p>
              <div className="grid gap-6 lg:grid-cols-2">
                {section.items.map((item) => (
                  <Card key={item.id} id={item.id} className="min-w-0 scroll-mt-24">
                    <CardHeader className="space-y-2">
                      <RatingPill rating={item.rating} lang={lang} />
                      <CardTitle className="text-lg leading-snug">{item.title}</CardTitle>
                      <p className="text-sm text-muted-foreground">{item.conditions}</p>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <p>{item.summary}</p>
                      <div>
                        <h3 lang={lang} className="text-sm font-semibold mb-1">{t("works.forYou", {}, lang)}</h3>
                        <p className="text-sm">{item.practical}</p>
                      </div>
                      <details className="text-sm">
                        <summary lang={lang} className="cursor-pointer font-medium text-primary">
                          {t("works.sources", { n: item.sources.length }, lang)}
                        </summary>
                        <ul className="mt-2 space-y-1.5">
                          {item.sources.map((s) => (
                            <li key={s.url}>
                              <a href={s.url} target="_blank" rel="noopener noreferrer" className="underline break-words">
                                {s.label}
                                <ExternalLink className="inline h-3 w-3 ml-1" aria-hidden="true" />
                              </a>
                            </li>
                          ))}
                        </ul>
                      </details>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          ))}
        </div>

        <footer className="mt-16 max-w-3xl space-y-2 text-sm text-muted-foreground">
          <p>
            {t("works.footerNews", {}, lang)}{" "}
            <Link href="/news#research" className="underline">
              {t("works.footerNewsLink", {}, lang)}
            </Link>
            . {t("works.footerSupport", {}, lang)}{" "}
            <Link href="/directory" className="underline">
              {t("works.footerSupportLink", {}, lang)}
            </Link>
            .
          </p>
        </footer>
      </div>
      </main>
    </div>
  )
}
