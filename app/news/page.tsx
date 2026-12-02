import Link from "next/link"
import { createClient as createSupabaseClient } from "@supabase/supabase-js"
import { Navigation } from "@/components/navigation"
import { DigestSignup } from "@/components/digest-signup"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ExternalLink, FlaskConical, Newspaper } from "lucide-react"
import { NEWS_WINDOW_DAYS, TOPICS } from "@/lib/feeds"
import { t, type MessageKey } from "@/lib/i18n"
import { getSiteLanguage } from "@/lib/i18n/server"

// Next 14 caches server-side fetches (including supabase-js reads) forever
// by default, so the first render's results stuck. Refresh every 5 minutes.
export const revalidate = 300

export async function generateMetadata() {
  const lang = await getSiteLanguage()
  return { title: t("meta.news.title", {}, lang), description: t("meta.news.desc", {}, lang) }
}

const DIGEST_MESSAGES: Record<string, MessageKey> = {
  subscribed: "news.digest.subscribed",
  unsubscribed: "news.digest.unsubscribed",
  invalid: "news.digest.invalid",
}

const LOCALES = { en: "en-GB", fr: "fr-FR", pt: "pt-PT" } as const

export default async function NewsPage(props: { searchParams: Promise<{ digest?: string; topic?: string }> }) {
  const searchParams = await props.searchParams;
  const lang = await getSiteLanguage()
  const tr = (key: MessageKey, vars?: Record<string, string | number>) => t(key, vars, lang)
  // Topic names are stored and filtered in English; only the label is translated.
  const topicLabel = (name: string) => (TOPICS.some((x) => x.name === name) ? tr(`news.topic.${name}` as MessageKey) : name)
  const formatDate = (d: string | null) =>
    d ? new Date(d).toLocaleDateString(LOCALES[lang], { day: "numeric", month: "short", year: "numeric" }) : ""
  // Plain anon client (no cookies) so the page can be cached; RLS hides
  // anything an admin has hidden.
  const supabase = createSupabaseClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
  const topic = TOPICS.some((t) => t.name === searchParams.topic) ? searchParams.topic! : null
  const research = (scope: "africa" | "global") => {
    const q = supabase.from("research_feed").select("id, title, url, journal, published_on, topics").eq("scope", scope)
    return (topic ? q.contains("topics", [topic]) : q).order("published_on", { ascending: false }).limit(20)
  }
  const [{ data: news }, { data: africa }, { data: global }, { data: ours }] = await Promise.all([
    supabase
      .from("news_items")
      .select("id, title, url, source, country, published_at")
      .gte("published_at", new Date(Date.now() - NEWS_WINDOW_DAYS * 86400000).toISOString())
      .order("published_at", { ascending: false })
      .limit(60),
    research("africa"),
    research("global"),
    // News the team publishes on /admin/content (RLS: published only).
    supabase
      .from("content_items")
      .select("id, slug, title, summary, published_at")
      .eq("kind", "news")
      .order("published_at", { ascending: false })
      .limit(3),
  ])
  const digestKey = searchParams.digest ? DIGEST_MESSAGES[searchParams.digest] : undefined

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main id="main-content">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
        <header className="max-w-3xl">
          <h1 className="text-4xl font-bold text-balance mb-3">{tr("news.title")}</h1>
          <p className="text-lg text-muted-foreground text-pretty">
            {tr("news.intro")}
          </p>
          {digestKey && (
            <p role="status" className="mt-4 rounded-md bg-primary/10 px-4 py-3 text-sm">
              {tr(digestKey)}
            </p>
          )}
        </header>

        {!!ours?.length && (
          <section aria-labelledby="ours-heading" className="space-y-4">
            <h2 id="ours-heading" className="text-2xl font-semibold">{tr("news.fromAnda")}</h2>
            <ul lang="en" className="grid md:grid-cols-3 gap-4">
              {ours.map((n) => (
                <li key={n.id}>
                  <Link href={`/blog/${n.slug}`} className="block h-full rounded-lg border p-4 hover:border-primary">
                    <p className="text-xs text-muted-foreground">{formatDate(n.published_at)}</p>
                    <p className="font-medium">{n.title}</p>
                    {n.summary && <p className="text-sm text-muted-foreground mt-1">{n.summary}</p>}
                  </Link>
                </li>
              ))}
            </ul>
            <Link href="/blog?kind=news" className="text-sm text-primary underline">{tr("news.allAnda")}</Link>
          </section>
        )}

        <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <section aria-labelledby="news-heading" className="space-y-4 min-w-0">
            <h2 id="news-heading" className="text-2xl font-semibold flex items-center gap-2">
              <Newspaper className="h-6 w-6 text-primary" /> {tr("news.fromAfrica")}
            </h2>
            {!news?.length ? (
              <p className="text-muted-foreground">{tr("news.noNews")}</p>
            ) : (
              <ul lang="en" className="divide-y rounded-lg border bg-card">
                {news.map((n) => (
                  <li key={n.id} className="p-4">
                    <a href={n.url} target="_blank" rel="noopener noreferrer" className="font-medium hover:text-primary">
                      {n.title}
                      <ExternalLink className="inline h-3.5 w-3.5 ml-1 align-baseline" aria-hidden="true" />
                    </a>
                    <p className="text-sm text-muted-foreground mt-1">
                      {[n.source, n.country, formatDate(n.published_at)].filter(Boolean).join(" · ")}
                    </p>
                  </li>
                ))}
              </ul>
            )}
            <p className="text-xs text-muted-foreground">
              {tr("news.headlinesBefore")}{" "}
              <a href="https://allafrica.com/" target="_blank" rel="noopener noreferrer" className="underline">
                allAfrica.com
              </a>
              {tr("news.headlinesAfter")}
            </p>
          </section>

          <aside className="min-w-0">
            <Card>
              <CardContent className="p-6">
                <DigestSignup />
              </CardContent>
            </Card>
          </aside>
        </div>

        <section id="research" aria-labelledby="research-heading" className="space-y-6 scroll-mt-24">
          <h2 id="research-heading" className="text-2xl font-semibold flex items-center gap-2">
            <FlaskConical className="h-6 w-6 text-primary" /> {tr("news.newResearch")}
          </h2>
          <p className="text-muted-foreground max-w-3xl">
            {tr("news.researchIntro")}{" "}
            <a href="https://europepmc.org/" target="_blank" rel="noopener noreferrer" className="underline">
              Europe PMC
            </a>
            .
          </p>
          <nav aria-label={tr("news.filterResearchByTopic")} className="flex flex-wrap gap-2">
            {[null, ...TOPICS.map((t) => t.name)].map((name) => {
              const active = name === topic
              return (
                <a
                  key={name ?? "all"}
                  href={name ? `/news?topic=${encodeURIComponent(name)}#research` : "/news#research"}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-full border px-3 py-1.5 text-sm ${active ? "border-primary bg-primary text-primary-foreground" : "hover:border-primary hover:text-primary"}`}
                >
                  {name ? topicLabel(name) : tr("news.allTopics")}
                </a>
              )
            })}
          </nav>
          <p className="text-sm text-muted-foreground">
            {tr("news.bigPictureBefore")}{" "}
            <a href="/learning/what-works" className="underline">
              {tr("footer.whatWorks")}
            </a>
            {tr("news.bigPictureAfter")}{" "}
            <a href="/news/research" className="underline">
              {tr("news.browseAll")}
            </a>
            .
          </p>
          <div className="grid gap-6 lg:grid-cols-2">
            {[
              { title: tr("news.byAfrican"), badge: tr("news.africanAuthors"), rows: africa },
              { title: tr("news.worldReviews"), badge: tr("news.worldwide"), rows: global },
            ].map((group) => (
              <Card key={group.title} className="min-w-0">
                <CardHeader>
                  <CardTitle className="text-lg">{group.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  {!group.rows?.length ? (
                    <p className="text-sm text-muted-foreground">
                      {topic ? tr("news.noTopicPapers", { topic: topicLabel(topic).toLowerCase() }) : tr("news.noPapers")}
                    </p>
                  ) : (
                    <ul className="space-y-4">
                      {group.rows.map((r) => (
                        <li key={r.id}>
                          <a href={r.url} lang="en" target="_blank" rel="noopener noreferrer" className="font-medium hover:text-primary">
                            {r.title}
                          </a>
                          <p className="text-sm text-muted-foreground mt-1">
                            {[r.journal, formatDate(r.published_on)].filter(Boolean).join(" · ")}
                          </p>
                          <div className="mt-1 flex flex-wrap gap-1">
                            <Badge variant="outline" className="text-xs">
                              {tr("news.openAccess", { scope: group.badge })}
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
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      </div>
      </main>
    </div>
  )
}
