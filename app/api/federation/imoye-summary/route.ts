import { NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { isFederationEnabled } from "@/lib/federation/config"
import { bearerToken, verifySiblingRequestToken } from "@/lib/federation/jwt"
import { summariseImoye } from "@/lib/imoye-summary"
import { logAudit } from "@/lib/audit"

// GET /api/federation/imoye-summary -- called by NeuRafiki with a request
// token it signed (scope "imoye_summary"), so a parent who has linked their
// two accounts can see in NeuRafiki how things are going in the IMOYE app.
// Only for learners the linked ANDA user owns (the parent), never for
// learners they merely help with. Numbers and target titles only; NeuRafiki
// shows it and does not store it. 404 when the accounts aren't linked.
export async function GET(request: Request) {
  if (!isFederationEnabled()) return NextResponse.json({ error: "Federation is not enabled" }, { status: 503 })

  const token = bearerToken(request)
  if (!token) return NextResponse.json({ error: "Missing token" }, { status: 401 })

  let claims
  try {
    claims = await verifySiblingRequestToken(token, "imoye_summary")
  } catch {
    return NextResponse.json({ error: "Invalid token" }, { status: 401 })
  }

  // Service role: the caller is NeuRafiki, not a signed-in ANDA user. Every
  // query below is limited to the user the signed token names.
  const service = createServiceClient()
  const { data: link } = await service
    .from("linked_accounts")
    .select("id")
    .eq("local_user_id", claims.target_remote_user_id)
    .eq("remote_app", "neurafiki")
    .eq("remote_user_id", claims.requesting_user_id)
    .eq("status", "active")
    .maybeSingle()
  if (!link) return NextResponse.json({ error: "Not linked" }, { status: 404 })

  const { data: owned } = await service.from("learner_profiles").select("id, name").eq("user_id", claims.target_remote_user_id)
  const ownedIds = (owned ?? []).map((l) => l.id)
  const { data: on } = ownedIds.length ? await service.from("imoye_learners").select("learner_id").in("learner_id", ownedIds) : { data: [] }
  const ids = (on ?? []).map((r) => r.learner_id)
  if (!ids.length) return NextResponse.json({ product: "anda", learners: [] })

  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  const [{ data: reports }, { data: targets }] = await Promise.all([
    service.from("imoye_daily_reports").select("id, learner_id, report_date, attendance, supersedes").in("learner_id", ids).gte("report_date", since),
    service.from("imoye_targets").select("learner_id, title, status").in("learner_id", ids).order("created_at"),
  ])

  await logAudit({ actorId: claims.target_remote_user_id, action: "view", resource: "IMOYE summary shown in NeuRafiki" })
  return NextResponse.json({
    product: "anda",
    learners: summariseImoye({ learners: (owned ?? []).filter((l) => ids.includes(l.id)), reports: reports ?? [], targets: targets ?? [] }),
  })
}
