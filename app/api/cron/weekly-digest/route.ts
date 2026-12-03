import { NextResponse } from "next/server"
import { loadLanguage, pickLanguage, t } from "@/lib/i18n"
import { createServiceClient } from "@/lib/supabase/service"
import { isCronRequest } from "@/lib/cron-auth"
import { appUrl, DIGEST_FROM, digestHtml, getResend, isDigestEmpty, type DigestContent } from "@/lib/digest"

export const dynamic = "force-dynamic"
export const maxDuration = 300

const BATCH_SIZE = 100 // Resend batch API limit

// Weekly (vercel.json). Skips the send entirely when nothing new came in.
// PostgREST returns at most 1,000 rows per request, so read the list in pages.
async function allSubscribers(supabase: ReturnType<typeof createServiceClient>) {
  const all: { email: string; token: string; language?: string | null }[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from("digest_subscribers")
      // "*": the language column arrives with scripts/068; naming it before then would fail the whole query.
      .select("*")
      .not("confirmed_at", "is", null)
      .order("created_at")
      .range(from, from + 999)
    if (error) return { data: all, error }
    all.push(...(data ?? []))
    if (!data || data.length < 1000) return { data: all, error: null }
  }
}

export async function GET(request: Request) {
  if (!isCronRequest(request)) {
    return NextResponse.json({ error: "Please sign in again." }, { status: 401 })
  }
  const resend = getResend()
  if (!resend) return NextResponse.json({ skipped: "RESEND_API_KEY not set" })

  const supabase = createServiceClient()
  const since = new Date(Date.now() - 7 * 86400000).toISOString()

  const [news, research, resources, subscribers] = await Promise.all([
    supabase.from("news_items").select("title, url, source, country").eq("is_hidden", false).gte("created_at", since).order("published_at", { ascending: false }).limit(15),
    supabase.from("research_feed").select("title, url, journal, scope").eq("is_hidden", false).gte("created_at", since).order("scope").order("published_on", { ascending: false }).limit(10),
    supabase.from("resources").select("name, country, url").eq("is_published", true).gte("created_at", since).limit(10),
    allSubscribers(supabase),
  ])
  if (news.error || research.error || resources.error || subscribers.error) {
    console.error("Digest query failed:", news.error ?? research.error ?? resources.error ?? subscribers.error)
    return NextResponse.json({ error: "Failed to build digest" }, { status: 500 })
  }

  const content: DigestContent = { news: news.data, research: research.data, resources: resources.data }
  if (isDigestEmpty(content)) return NextResponse.json({ skipped: "nothing new this week" })

  const base = appUrl()
  const langOf = (s: { language?: string | null }) => pickLanguage(s.language)
  await Promise.all([...new Set(subscribers.data.map(langOf))].map(loadLanguage))
  let sent = 0
  let failedBatches = 0
  for (let i = 0; i < subscribers.data.length; i += BATCH_SIZE) {
    const batch = subscribers.data.slice(i, i + BATCH_SIZE).map((s) => {
      const unsubscribeUrl = `${base}/api/digest/unsubscribe?token=${s.token}`
      return {
        from: DIGEST_FROM,
        to: s.email,
        subject: t("email.digest.subject", {}, langOf(s)),
        html: digestHtml(content, unsubscribeUrl, langOf(s)),
        headers: { "List-Unsubscribe": `<${unsubscribeUrl}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
      }
    })
    const { error } = await resend.batch.send(batch)
    if (error) {
      console.error(`Digest batch ${i / BATCH_SIZE} failed:`, error)
      failedBatches++
    } else sent += batch.length
  }

  // A run that lost a batch answers 500, so it shows as failed in Vercel instead of passing quietly.
  return NextResponse.json({ sent, subscribers: subscribers.data.length, failedBatches }, { status: failedBatches ? 500 : 200 })
}
