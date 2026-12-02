import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Navigation } from "@/components/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { describePermissions, roleLabel } from "@/lib/support-team"
import { AcceptInviteButton } from "./accept-invite-button"
import { t } from "@/lib/i18n"
import { getSiteLanguage } from "@/lib/i18n/server"

// Landing page for emailed invite links. Accepting is a deliberate POST
// (button), never a side effect of opening the link, so email link
// scanners can't accept on someone's behalf.
export default async function AcceptInvitePage(props: { searchParams: Promise<{ invite?: string; token?: string }> }) {
  const searchParams = await props.searchParams;
  const { invite, token } = searchParams
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    const back = `/team/accept?invite=${encodeURIComponent(invite ?? "")}&token=${encodeURIComponent(token ?? "")}`
    redirect(`/auth/login?redirectTo=${encodeURIComponent(back)}`)
  }

  // RLS shows the invitee only invites addressed to their own email.
  const { data: row } = invite
    ? await supabase
        .from("support_team_members")
        .select("id, learner_name, role, permissions, status, invite_expires_at")
        .eq("id", invite)
        .maybeSingle()
    : { data: null }

  const lang = await getSiteLanguage()
  const [notFoundBefore, notFoundAfter] = t("teamdash.accept.notFound", {}, lang).split("{email}")
  const expired = row?.invite_expires_at ? new Date(row.invite_expires_at) <= new Date() : false

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main id="main-content" className="container mx-auto px-4 py-12 max-w-xl">
        <Card>
          <CardHeader>
            <CardTitle>{t("teamdash.accept.title", {}, lang)}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            {!row || !token ? (
              <p>
                {notFoundBefore}
                <strong>{user.email}</strong>
                {notFoundAfter}
              </p>
            ) : row.status === "active" ? (
              <p>{t("teamdash.accept.already", { name: row.learner_name }, lang)}</p>
            ) : expired ? (
              <p>{t("teamdash.accept.expired", {}, lang)}</p>
            ) : (
              <>
                <p>
                  {t("teamdash.accept.join", {}, lang)
                    .split(/(\{name\}|\{role\})/)
                    .map((part, i) =>
                      part === "{name}" ? (
                        <strong key={i}>{row.learner_name}</strong>
                      ) : part === "{role}" ? (
                        <span key={i} lang="en">
                          {roleLabel(row.role)}
                        </span>
                      ) : (
                        part
                      ),
                    )}{" "}
                  <span lang="en">{describePermissions(row.permissions)}</span>
                </p>
                <AcceptInviteButton inviteId={row.id} token={token} />
              </>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
