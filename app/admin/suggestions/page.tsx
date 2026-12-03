import Link from "next/link"
import { revalidatePath } from "next/cache"
import { Navigation } from "@/components/navigation"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { createServiceClient } from "@/lib/supabase/service"
import { requireStaff, staffForAction } from "@/lib/admin"
import { logAdminAction } from "@/lib/admin/audit"

export const dynamic = "force-dynamic"
export const metadata = { title: "App, course and research suggestions | ANDA", robots: { index: false } }

// What visitors suggest on /apps-tools, /learning and /research. Each
// suggestion table has the same columns as the list it feeds, so approving
// copies those columns across. Directory suggestions have their own page.
const KINDS = {
  apps: {
    label: "App or tool",
    from: "apps_tools_submissions",
    to: "apps_tools",
    title: "name",
    cols: ["name", "developer", "description", "category", "type", "platforms", "price", "url", "country_origin"],
  },
  learning: {
    label: "Course or training",
    from: "learning_resource_submissions",
    to: "learning_resources",
    title: "title",
    cols: ["title", "provider", "description", "format", "price", "platform", "url", "country_origin"],
  },
  research: {
    label: "Research paper",
    from: "research_paper_submissions",
    to: "research_papers",
    title: "title",
    cols: ["title", "authors", "journal", "year", "summary", "url"],
  },
} as const
type Kind = keyof typeof KINDS
const isKind = (k: unknown): k is Kind => typeof k === "string" && k in KINDS

type Row = Record<string, unknown> & { id: string; submitted_by_email: string | null; created_at: string }

/** Only web links are published or shown as links; anything else (javascript:, data:) is dropped. */
const webUrl = (v: unknown) => (typeof v === "string" && /^https?:\/\//i.test(v.trim()) ? v.trim() : null)

async function decide(formData: FormData) {
  "use server"
  const staff = await staffForAction("directory.moderate")
  if (!staff) return
  const kind = formData.get("kind")
  const id = String(formData.get("id") ?? "")
  const approve = formData.get("decision") === "approve"
  if (!isKind(kind) || !id) return
  const k = KINDS[kind]
  const db = createServiceClient()

  const { data: s } = await db.from(k.from).select("*").eq("id", id).eq("status", "pending").maybeSingle<Row>()
  if (!s) return

  let publishedId: string | null = null
  if (approve) {
    const entry = Object.fromEntries(k.cols.map((c) => [c, c === "url" ? webUrl(s[c]) : s[c]]))
    const { data, error } = await db
      .from(k.to)
      .insert({ ...entry, verified: formData.get("verified") === "on", is_published: true })
      .select("id")
      .single()
    if (error) {
      console.error("Publishing suggestion failed:", error)
      return
    }
    publishedId = data.id
  }

  await db.from(k.from).update({ status: approve ? "approved" : "rejected" }).eq("id", id).eq("status", "pending")
  await logAdminAction(staff, approve ? "directory.publish" : "directory.reject", {
    type: k.from,
    id,
    before: { status: "pending" },
    after: { status: approve ? "approved" : "rejected", ...(publishedId && { published_id: publishedId }) },
  })
  revalidatePath("/admin/suggestions")
}

export default async function SuggestionsPage() {
  await requireStaff("directory.moderate")
  const db = createServiceClient()
  const kinds = Object.keys(KINDS) as Kind[]
  const results = await Promise.all(
    kinds.map((kind) => db.from(KINDS[kind].from).select("*").eq("status", "pending").order("created_at", { ascending: true }).limit(100)),
  )
  const pending = kinds.flatMap((kind, i) => ((results[i].data ?? []) as Row[]).map((row) => ({ kind, row })))

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8 max-w-4xl">
        <header className="space-y-2">
          <h1 className="text-3xl font-bold">App, course and research suggestions</h1>
          <p className="text-muted-foreground">
            {pending.length} waiting. Open the link and check it is real and relevant before publishing. Tick
            &quot;Verified&quot; only if you confirmed the details yourself; otherwise it is listed as unverified.
          </p>
          <p>
            <Link href="/admin" className="text-primary underline">
              Admin dashboard
            </Link>
          </p>
        </header>

        {pending.length === 0 ? (
          <p className="text-muted-foreground">Nothing waiting for review.</p>
        ) : (
          <ul className="space-y-6">
            {pending.map(({ kind, row }) => {
              const k = KINDS[kind]
              const url = webUrl(row.url)
              return (
                <li key={`${kind}-${row.id}`} className="rounded-lg border p-5 space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-semibold">{String(row[k.title] ?? "Untitled")}</h2>
                    <Badge variant="outline">{k.label}</Badge>
                  </div>
                  <dl className="space-y-1 text-sm">
                    {k.cols
                      .filter((c) => c !== k.title && c !== "url" && row[c] != null && String(row[c]) !== "" && String(row[c]) !== "[]")
                      .map((c) => (
                        <div key={c} className="grid grid-cols-[9rem_1fr] gap-2">
                          <dt className="text-muted-foreground capitalize">{c.replace(/_/g, " ")}</dt>
                          <dd className="break-words">{Array.isArray(row[c]) ? (row[c] as unknown[]).join(", ") : String(row[c])}</dd>
                        </div>
                      ))}
                    <div className="grid grid-cols-[9rem_1fr] gap-2">
                      <dt className="text-muted-foreground">Link</dt>
                      <dd className="break-words">
                        {url ? (
                          <a href={url} target="_blank" rel="noopener noreferrer" className="text-primary underline">
                            {url}
                          </a>
                        ) : (
                          "No usable web link given"
                        )}
                      </dd>
                    </div>
                    <div className="grid grid-cols-[9rem_1fr] gap-2">
                      <dt className="text-muted-foreground">Suggested</dt>
                      <dd>
                        {new Date(row.created_at).toLocaleDateString()}
                        {row.submitted_by_email ? ` by ${row.submitted_by_email}` : ""}
                      </dd>
                    </div>
                  </dl>
                  <form action={decide} className="flex flex-wrap items-center gap-3">
                    <input type="hidden" name="kind" value={kind} />
                    <input type="hidden" name="id" value={row.id} />
                    <label className="flex items-center gap-2 text-sm">
                      <input type="checkbox" name="verified" /> Verified
                    </label>
                    <Button type="submit" name="decision" value="approve" size="sm">
                      Publish
                    </Button>
                    <Button type="submit" name="decision" value="reject" size="sm" variant="outline">
                      Reject
                    </Button>
                  </form>
                </li>
              )
            })}
          </ul>
        )}
      </main>
    </div>
  )
}
