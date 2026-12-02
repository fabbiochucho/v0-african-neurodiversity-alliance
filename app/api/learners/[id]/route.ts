import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { dbErrorResponse } from "@/lib/api-error"
import { logAudit } from "@/lib/audit"

// DELETE /api/learners/[id] { confirm: "<the person's name>" }
// Owner only. Removes the person and everything under them (plan, goals,
// check-ins, reports, records, consents, support team) and their uploaded files.
// Signed-in users have no delete policy on learner_profiles, so the delete runs
// with the service role after ownership and the typed name are checked here.
export async function DELETE(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 })

  const { data: learner } = await supabase
    .from("learner_profiles")
    .select("id, name")
    .eq("id", params.id)
    .eq("user_id", user.id)
    .maybeSingle()
  if (!learner) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const body = await request.json().catch(() => ({}))
  if (typeof body.confirm !== "string" || body.confirm.trim() !== learner.name.trim()) {
    return NextResponse.json({ error: `Type the name exactly as shown (${learner.name}) to confirm.` }, { status: 400 })
  }

  const service = createServiceClient()
  const { data: files } = await service.from("learner_records").select("file_path").eq("learner_id", learner.id).not("file_path", "is", null)
  const { error } = await service.from("learner_profiles").delete().eq("id", learner.id).eq("user_id", user.id)
  if (error) return dbErrorResponse(error)

  const paths = (files ?? []).map((f) => f.file_path as string)
  if (paths.length > 0) {
    const { error: storageError } = await service.storage.from("learner-files").remove(paths)
    if (storageError) console.error("Learner deleted but files remain:", learner.id, storageError)
  }
  await logAudit({ actorId: user.id, ownerId: user.id, action: "delete", resource: "person and all their records deleted" })
  return NextResponse.json({ ok: true })
}
