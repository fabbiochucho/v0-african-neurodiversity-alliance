import Link from "next/link"
import { redirect } from "next/navigation"
import { AdminPage } from "@/components/admin/admin-page"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { createServiceClient } from "@/lib/supabase/service"
import { requireStaff, staffForAction } from "@/lib/admin"
import { logAdminAction } from "@/lib/admin/audit"

export const dynamic = "force-dynamic"
export const metadata = { title: "Safeguarding | ANDA admin", robots: { index: false } }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const waited = (iso: string) => {
  const hours = Math.floor((Date.now() - new Date(iso).getTime()) / 3_600_000)
  return hours < 1 ? "under an hour" : hours < 48 ? `${hours} hours` : `${Math.floor(hours / 24)} days`
}

// Keep a reported post (the reports are closed) or remove it for everyone.
async function decide(formData: FormData) {
  "use server"
  const postId = String(formData.get("post") ?? "")
  const op = String(formData.get("op") ?? "")
  const staff = await staffForAction("community.moderate")
  if (!staff || !UUID.test(postId)) return
  const db = createServiceClient()
  let message = "Nothing changed."
  const { data: post } = await db.from("community_posts").select("id, user_id, category, title, body, created_at").eq("id", postId).maybeSingle()
  if (post && op === "keep") {
    const { data: closed } = await db
      .from("community_reports")
      .update({ handled_at: new Date().toISOString(), handled_by: staff.email })
      .eq("post_id", postId)
      .is("handled_at", null)
      .select("reporter_id")
    if (closed?.length) {
      await logAdminAction(staff, "community.report_keep", { type: "community_post", id: postId, after: { reports: closed.length } })
      message = "Post kept. Its reports are closed."
    }
  } else if (post && op === "remove") {
    const { error } = await db.from("community_posts").delete().eq("id", postId)
    if (!error) {
      // The removed post is kept in the audit log, as the record of what was taken down and why it could be.
      await logAdminAction(staff, "community.post_remove", { type: "community_post", id: postId, before: post, after: null })
      message = "Post removed."
    }
  }
  redirect(`/admin/safeguarding?msg=${encodeURIComponent(message)}`)
}

interface ReportRow {
  post_id: string
  created_at: string
  community_posts: { id: string; user_id: string; category: string; title: string; body: string; created_at: string } | null
}

export default async function SafeguardingPage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  await requireStaff("community.moderate")
  const sp = await searchParams
  const db = createServiceClient()
  const [{ data: reports, error }, { data: crisis }] = await Promise.all([
    db
      .from("community_reports")
      .select("post_id, created_at, community_posts(id, user_id, category, title, body, created_at)")
      .is("handled_at", null)
      .order("created_at"),
    db.from("expert_questions").select("id, created_at").eq("status", "open").eq("crisis", true).order("created_at"),
  ])

  // One entry per post: how many people reported it and how long the first report has waited.
  const byPost = new Map<string, { post: NonNullable<ReportRow["community_posts"]>; count: number; first: string }>()
  for (const r of (reports ?? []) as unknown as ReportRow[]) {
    if (!r.community_posts) continue
    const entry = byPost.get(r.post_id)
    if (entry) entry.count++
    else byPost.set(r.post_id, { post: r.community_posts, count: 1, first: r.created_at })
  }
  const queue = [...byPost.values()]

  return (
    <AdminPage title="Safeguarding" intro="Things that may need a person to look now: questions the safety check flagged, and community posts people reported." message={sp.msg}>
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Questions flagged by the safety check ({crisis?.length ?? 0} open)</CardTitle>
          <CardDescription>The person was already shown the crisis message. These still need a reply from a person.</CardDescription>
        </CardHeader>
        <CardContent className="text-sm">
          {!crisis?.length ? (
            <p className="text-muted-foreground">None waiting.</p>
          ) : (
            <p>
              The oldest has waited {waited(crisis[0].created_at)}.{" "}
              <Link href="/admin/questions" className="text-primary underline">Answer them in Questions for an expert</Link>
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Reported community posts ({queue.length})</CardTitle>
          <CardDescription>Oldest first. Removing a post deletes it and its replies for everyone; the removed text is kept in the audit log.</CardDescription>
        </CardHeader>
        <CardContent>
          {error ? (
            <p role="alert" className="text-destructive">Couldn&apos;t load reports. Check that migration 071 is applied.</p>
          ) : queue.length === 0 ? (
            <p className="text-sm text-muted-foreground">No reports waiting.</p>
          ) : (
            <ul className="divide-y text-sm">
              {queue.map(({ post, count, first }) => (
                <li key={post.id} className="py-4 space-y-2">
                  <p className="text-muted-foreground">
                    Reported by {count} {count === 1 ? "person" : "people"} · waiting {waited(first)} · posted {post.created_at.slice(0, 10)} in {post.category}
                  </p>
                  <h3 className="font-medium">{post.title}</h3>
                  <p className="whitespace-pre-wrap break-words">{post.body}</p>
                  <div className="flex flex-wrap items-center gap-3">
                    <form action={decide}>
                      <input type="hidden" name="post" value={post.id} />
                      <input type="hidden" name="op" value="keep" />
                      <Button type="submit" size="sm" variant="outline">Keep post</Button>
                    </form>
                    <form action={decide}>
                      <input type="hidden" name="post" value={post.id} />
                      <input type="hidden" name="op" value="remove" />
                      <Button type="submit" size="sm" variant="destructive">Remove post</Button>
                    </form>
                    <Link href={`/admin/users/${post.user_id}`} className="text-primary underline">Open the author&apos;s account</Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </AdminPage>
  )
}
