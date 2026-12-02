import Link from "next/link"
import { createClient as createSupabaseClient } from "@supabase/supabase-js"
import { Navigation } from "@/components/navigation"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { RESEARCH_WINDOW_DAYS, TOPICS } from "@/lib/feeds"
import { t, type MessageKey } from "@/lib/i18n"
import { getSiteLanguage } from "@/lib/i18n/server"

// Feed tables change once a day; refresh at most every 5 minutes (Next 14
// otherwise caches supabase-js fetches forever, see /news).
export const revalidate = 300

export async function generateMetadata() {
  const lang = await getSiteLanguage()
  return { title: t("meta.research.title", {}, lang), description: t("meta.research.desc", {}, lang) }
}

const PAGE_SIZE = 30

type Params = { q?: string; scope?: string; topic?: string; year?: string; page?: string }

const LOCALES = { en: "en-GB", fr: "fr-FR", pt: "pt-PT" } as const

export default async function ResearchLibraryPage(props: { searchParams: Promise<Params> }) {
  const searchParams = await props.searchParams;
  const lang = await getSiteLanguage()
  const tr = (key: MessageKey, vars?: Record<string, string | number>) => t(key, vars, lang)
  // Topic names are stored and filtered in English; only the label is translated.
  const topicLabel = (name: string) => (TOPICS.some((x) => x.name === name) ? tr(`news.topic.${name}` as MessageKey) : name)
  const formatDate = (d: string | null) =>
    d ? new Date(d).toLocaleDateString(LOCALES[lang], { day: "numeric", month: "short", year: "numeric" }) : ""
  const supabase = createSupabaseClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)

  const thisYear = new Date().getUTCFullYear()
  const years = Array.from({ length: Math.ceil(RESEARCH_WINDOW_DAYS / 365) + 1 }, (_, i) => thisYear - i)
  const q = (searchParams.q ?? "").trim().slice(0, 100)
  const scope = searchParams.scope === "africa" || searchParams.scope === "global" ? searchParams.scope : null
  const topic = TOPICS.some((t) => t.name === searchParams.topic) ? searchParams.topic! : null
  const year = years.includes(Number(searchParams.year)) ? Number(searchParams.year) : null
  const page = Math.max(1, Math.min(Number(searchParams.page) || 1, 500))

  let query = supabase
    .from("research_feed")
    .select("id, title, url, authors, journal, published_on, scope, topics", { count: "exact" })
  if (q) query = query.ilike("title", `%${q.replace(/[%_\\]/g, (c) => `\\${c}`)}%`)
  if (scope) query = query.eq("scope", scope)
  if (topic) query = query.contains("topics", [topic])
  if (year) query = query.gte("published_on", `${year}-01-01`).lte("published_on", `${year}-12-31`)
  const { data: papers, count, error } = await query
    .order("published_on", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1)

  const total = count ?? 0
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const link = (changes: Partial<Params>) => {
    const next = { q: q || undefined, scope: scope ?? undefined, topic: topic ?? undefined, year: year ? String(year) : undefined, ...changes }
    const qs = new URLSearchParams(Object.entries(next).filter(([, v]) => v) as [string, string][])
    const s = qs.toString()
    return s ? `/news/research?${s}` : "/news/research"
  }

  const chip = (active: boolean) =>
    `rounded-full border px-3 py-1.5 text-sm ${active ? "border-primary bg-primary text-primary-foreground" : "hover:border-primary hover:text-primary"}`

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main id="main-content">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <header className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-wider text-primary mb-2">{tr("news.title")}</p>
          <h1 className="text-4xl font-bold text-balance mb-3">{tr("news.lib.title")}</h1>
          <p className="text-lg text-muted-foreground text-pretty">
            {tr("news.lib.intro")}{" "}
            <a href="https://europepmc.org/" target="_blank" rel="noopener noreferrer" className="underline">
              Europe PMC
            </a>
            .
          </p>
        </header>

        <form action="/news/research" className="flex flex-col sm:flex-row gap-2 max-w-2xl" role="search">
          {scope && <input type="hidden" name="scope" value={scope} />}
          {topic && <input type="hidden" name="topic" value={topic} />}
          {year && <input type="hidden" name="year" value={year} />}
          <label htmlFor="research-q" className="sr-only">
            {tr("news.lib.searchLabel")}
          </label>
          <Input id="research-q" name="q" defaultValue={q} placeholder={tr("news.lib.searchPlaceholder")} />
          <Button type="submit">{tr("news.lib.search")}</Button>
        </form>

        <div className="space-y-3">
          <nav aria-label={tr("news.lib.filterAuthors")} className="flex flex-wrap gap-2">
            {[
              { v: null, label: tr("news.lib.allPapers") },
              { v: "africa", label: tr("news.africanAuthors") },
              { v: "global", label: tr("news.lib.worldReviews") },
            ].map((o) => (
              <a key={o.v ?? "all"} href={link({ scope: o.v ?? undefined, page: undefined })} aria-current={scope === o.v ? "page" : undefined} className={chip(scope === o.v)}>
                {o.label}
              </a>
            ))}
          </nav>
          <nav aria-label={tr("news.lib.filterTopic")} className="flex flex-wrap gap-2">
            {[null, ...TOPICS.map((t) => t.name)].map((name) => (
              <a key={name ?? "all"} href={link({ topic: name ?? undefined, page: undefined })} aria-current={topic === name ? "page" : undefined} className={chip(topic === name)}>
                {name ? topicLabel(name) : tr("news.allTopics")}
              </a>
            ))}
          </nav>
          <nav aria-label={tr("news.lib.filterYear")} className="flex flex-wrap gap-2">
            {[null, ...years].map((y) => (
              <a key={y ?? "all"} href={link({ year: y ? String(y) : undefined, page: undefined })} aria-current={year === y ? "page" : undefined} className={chip(year === y)}>
                {y ?? tr("news.lib.allYears")}
              </a>
            ))}
          </nav>
        </div>

        {error ? (
          <p className="rounded-md bg-muted p-4">{tr("news.lib.loadError")}</p>
        ) : !papers?.length ? (
          <div className="rounded-lg border p-8 text-center space-y-3">
            <p className="font-medium">{tr("news.lib.noMatch")}</p>
            <Button variant="outline" asChild>
              <Link href="/news/research">{tr("news.lib.clearFilters")}</Link>
            </Button>
          </div>
        ) : (
          <>
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {tr(total === 1 ? "news.lib.countOne" : "news.lib.count", { n: total.toLocaleString(LOCALES[lang]), page, pages })}
            </p>
            <ul className="divide-y rounded-lg border bg-card">
              {papers.map((r) => (
                <li key={r.id} className="p-4">
                  <a href={r.url} lang="en" target="_blank" rel="noopener noreferrer" className="font-medium hover:text-primary break-words">
                    {r.title}
                  </a>
                  <p className="text-sm text-muted-foreground mt-1 break-words">
                    {[r.authors, r.journal, formatDate(r.published_on)].filter(Boolean).join(" · ")}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    <Badge variant="outline" className="text-xs">
                      {tr("news.openAccess", { scope: tr(r.scope === "africa" ? "news.africanAuthors" : "news.worldwide") })}
                    </Badge>
                    {r.topics?.map((topicName: string) => (
                      <Badge key={topicName} variant="secondary" className="text-xs">
                        {topicLabel(topicName)}
                      </Badge>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
            <nav aria-label={tr("news.lib.pages")} className="flex items-center justify-between gap-4">
              {page > 1 ? (
                <Button variant="outline" asChild>
                  <a href={link({ page: String(page - 1) })}>{tr("news.lib.previous")}</a>
                </Button>
              ) : (
                <span />
              )}
              {page < pages && (
                <Button variant="outline" asChild>
                  <a href={link({ page: String(page + 1) })}>{tr("news.lib.next")}</a>
                </Button>
              )}
            </nav>
          </>
        )}
      </div>
      </main>
    </div>
  )
}
