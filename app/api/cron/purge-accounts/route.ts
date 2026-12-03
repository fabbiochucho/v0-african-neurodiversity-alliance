import { NextResponse } from "next/server"
import { isCronRequest } from "@/lib/cron-auth"
import { createServiceClient } from "@/lib/supabase/service"
import { deleteAccountData } from "@/lib/account-deletion"
import { logAdminAction } from "@/lib/admin/audit"

export const dynamic = "force-dynamic"
export const maxDuration = 300

// Daily: clears unsent Telegram questions, and permanently deletes accounts staff soft-deleted more than 30 days ago and didn't restore.
export async function GET(request: Request) {
  if (!isCronRequest(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const db = createServiceClient()
  const { data: due, error } = await db
    .from("account_admin_status")
    .select("user_id, deleted_at, deleted_reason, updated_by")
    .not("deleted_at", "is", null)
    .lte("delete_after", new Date().toISOString())
    .limit(100)
  if (error) return NextResponse.json({ error: "Couldn't load accounts to purge." }, { status: 500 })

  let purged = 0
  let failed = 0
  for (const row of due ?? []) {
    try {
      await deleteAccountData(db, row.user_id)
      purged++
      await logAdminAction({ userId: null, email: "system:purge" }, "users.purge", {
        type: "user",
        id: row.user_id,
        before: { deleted_at: row.deleted_at, deleted_by: row.updated_by, reason: row.deleted_reason },
      })
    } catch (e) {
      console.error("Purge failed for one account:", e)
      failed++
    }
  }
  // A question typed in Telegram waits for the "ask an expert" button. Don't keep it past a day.
  // ponytail: clears all of them once a day (no timestamp column); a question typed just before the run needs retyping.
  await db.from("telegram_links").update({ pending_question: null }).not("pending_question", "is", null)

  // An account that could not be deleted answers 500, so the run shows as failed in Vercel.
  return NextResponse.json({ due: due?.length ?? 0, purged, failed }, { status: failed ? 500 : 200 })
}
