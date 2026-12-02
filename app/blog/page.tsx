import Link from "next/link"
import { createClient as createSupabaseClient } from "@supabase/supabase-js"
import { Navigation } from "@/components/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { CONTENT_KINDS, isContentKind, type ContentKind } from "@/lib/content"
import { t } from "@/lib/i18n"
import { getSiteLanguage } from "@/lib/i18n/server"

// Posts written on /admin/content. Refreshed when staff publish, and every 5 minutes.
export const revalidate = 300
export async function generateMetadata() {
  const lang = await getSiteLanguage()
  return { title: t("blog.metaTitle", {}, lang), description: t("blog.metaDescription", {}, lang) }
}

const DATE_LOCALE = { en: "en-GB", fr: "fr-FR", pt: "pt-PT" }

export default async function BlogPage(props: { searchParams: Promise<{ kind?: string }> }) {
  const { kind } = await props.searchParams
  const lang = await getSiteLanguage()
  const date = (d: string | null) => (d ? new Date(d).toLocaleDateString(DATE_LOCALE[lang], { day: "numeric", month: "short", year: "numeric" }) : "")
  // Plain anon client: RLS shows published posts only.
  const supabase = createSupabaseClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
  let q = supabase
    .from("content_items")
    .select("id, kind, slug, title, summary, cover_image_url, published_at")
    .order("published_at", { ascending: false })
    .limit(60)
  if (isContentKind(kind)) q = q.eq("kind", kind)
  const { data: posts } = await q

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main id="main-content" className="container mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <header className="max-w-3xl space-y-3">
          <h1 className="text-4xl font-bold">{t("blog.title", {}, lang)}</h1>
          <p className="text-lg text-muted-foreground">{t("blog.intro", {}, lang)}</p>
        </header>
        <nav aria-label={t("blog.filter", {}, lang)} className="flex flex-wrap gap-2 text-sm">
          <Link href="/blog" aria-current={!isContentKind(kind) ? "page" : undefined} className={`rounded-full px-4 py-1.5 ${!isContentKind(kind) ? "bg-primary text-primary-foreground" : "border"}`}>{t("blog.all", {}, lang)}</Link>
          {(Object.keys(CONTENT_KINDS) as ContentKind[]).map((v) => (
            <Link key={v} href={`/blog?kind=${v}`} aria-current={kind === v ? "page" : undefined} className={`rounded-full px-4 py-1.5 ${kind === v ? "bg-primary text-primary-foreground" : "border"}`}>{t(`blog.kind.${v}`, {}, lang)}</Link>
          ))}
        </nav>
        {!posts?.length ? (
          <p className="text-muted-foreground">{t("blog.empty", {}, lang)}</p>
        ) : (
          <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {posts.map((p) => (
              <li key={p.id}>
                <Link href={`/blog/${p.slug}`} className="block h-full rounded-xl focus-visible:outline-2 focus-visible:outline-primary">
                  <Card className="h-full overflow-hidden hover:border-primary">
                    {p.cover_image_url && (
                      // eslint-disable-next-line @next/next/no-img-element -- images are unoptimised site-wide
                      <img src={p.cover_image_url} alt="" className="w-full aspect-[16/9] object-cover" loading="lazy" />
                    )}
                    <CardHeader>
                      <p className="text-xs uppercase tracking-wide text-primary">{t(`blog.kind.${p.kind as ContentKind}`, {}, lang)} · {date(p.published_at)}</p>
                      <CardTitle lang="en" className="text-lg">{p.title}</CardTitle>
                    </CardHeader>
                    {p.summary && <CardContent lang="en" className="text-sm text-muted-foreground">{p.summary}</CardContent>}
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  )
}
