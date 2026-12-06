import { NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { sendInviteEmail } from "@/lib/support-team-invite"
import { appUrl } from "@/lib/app-url"
import { sendPush } from "@/lib/imoye-push"
import { IMOYE_WEB_ORIGIN } from "@/lib/imoye-web"

// Email and phone alerts for the IMOYE phone app (scripts/070, 072). Both say only
// that there is something new and to sign in: no learner name, no sender, no content.
//
// The app calls this, with the person's own sign-in token, after it has saved
// something. It emails the people the caller's own actions created
// notifications for, and nobody else.
//   POST {}                      alerts for the caller's un-emailed notifications, by email
//                                and to the phones of people who turned notifications on
//   POST { "invite_id": "..." }  tells an invited person how to join (once an hour at most)

const page = (lines: string[]) =>
  `<!DOCTYPE html><html lang="en"><body style="font-family:Arial,sans-serif;line-height:1.6;color:#26343B;max-width:560px;margin:0 auto;padding:20px">${lines.map((l) => `<p>${l}</p>`).join("")}</body></html>`

const PRIVATE = "This email does not include any details, to keep them private."

// The IMOYE web app calls this from a browser on another site. It is let in by name;
// the caller is still known only by the sign-in token in the request, never by a cookie.
const CORS = {
  "Access-Control-Allow-Origin": IMOYE_WEB_ORIGIN,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, content-type",
  Vary: "Origin",
}
export const OPTIONS = () => new NextResponse(null, { status: 204, headers: CORS })

export async function POST(request: Request) {
  const response = await handle(request)
  for (const [k, v] of Object.entries(CORS)) response.headers.set(k, v)
  return response
}

async function handle(request: Request) {
  const token = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "")
  if (!token) return NextResponse.json({ error: "not signed in" }, { status: 401 })
  const admin = createServiceClient()
  const { data: auth } = await admin.auth.getUser(token)
  const caller = auth?.user
  if (!caller) return NextResponse.json({ error: "not signed in" }, { status: 401 })

  const body = await request.json().catch(() => ({}))

  if (typeof body?.invite_id === "string") {
    const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString()
    // Claim the send first, so repeated calls cannot email the same person again and again.
    const { data: invite } = await admin
      .from("support_team_members")
      .update({ invite_sent_at: new Date().toISOString() })
      .eq("id", body.invite_id)
      .eq("owner_id", caller.id)
      .eq("status", "pending")
      .not("imoye_role", "is", null)
      .or(`invite_sent_at.is.null,invite_sent_at.lt.${hourAgo}`)
      .select("invited_email")
      .maybeSingle()
    if (!invite) return NextResponse.json({ sent: 0 })
    const sent = await sendInviteEmail(invite.invited_email, {
      subject: "You have been invited to ÌMÒYE",
      html: page([
        "You have been invited to join a learner's team in ÌMÒYE.",
        `ÌMÒYE uses ANDA accounts. If you do not have one, create it with this email address at <a href="${appUrl()}/auth/sign-up">${appUrl()}/auth/sign-up</a>.`,
        "Then install the ÌMÒYE app (the person who invited you will send it to you) and sign in. Your invitation will be waiting.",
        PRIVATE,
      ]),
    })
    return NextResponse.json({ sent: sent ? 1 : 0 })
  }

  const { data: pending } = await admin
    .from("imoye_notifications")
    .select("id, user_id")
    .eq("actor_id", caller.id)
    .is("emailed_at", null)
    .gt("created_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
  if (!pending?.length) return NextResponse.json({ sent: 0 })

  // Mark them first: a second call while these are being sent finds nothing to do.
  await admin.from("imoye_notifications").update({ emailed_at: new Date().toISOString() }).in("id", pending.map((n) => n.id))

  const recipients = [...new Set(pending.map((n) => n.user_id))]
  const { data: phones } = await admin.from("imoye_push_tokens").select("token").in("user_id", recipients)
  const push = await sendPush((phones ?? []).map((p) => p.token))
  if (push.dead.length) await admin.from("imoye_push_tokens").delete().in("token", push.dead)

  let sent = 0
  for (const userId of recipients) {
    // Someone already emailed who has not opened the app since does not get a second email.
    const { count } = await admin
      .from("imoye_notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .is("read_at", null)
      .not("emailed_at", "is", null)
      .not("id", "in", `(${pending.map((n) => n.id).join(",")})`)
    if (count) continue
    const { data } = await admin.auth.admin.getUserById(userId)
    const ok =
      data?.user?.email &&
      (await sendInviteEmail(data.user.email, {
        subject: "ÌMÒYE: there is an update",
        html: page(["There is an update for you in ÌMÒYE.", "Open the ÌMÒYE app and sign in to read it.", PRIVATE]),
      }))
    if (ok) sent++
  }
  return NextResponse.json({ sent, pushed: push.sent })
}
