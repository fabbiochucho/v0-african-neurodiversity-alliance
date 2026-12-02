import { redirect } from "next/navigation"
import { aiProvider } from "@/lib/ai"
import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { NEWSLETTER_CONSENT } from "@/lib/newsletter"
import { Navigation } from "@/components/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { hasActiveConsent } from "@/lib/companion"
import { WithdrawButton, DeleteAccount } from "./privacy-actions"
import { t, type MessageKey } from "@/lib/i18n"
import { getSiteLanguage } from "@/lib/i18n/server"

const DATE_LOCALES: Record<string, string> = { en: "en-GB", fr: "fr-FR", pt: "pt-PT" }

// Brief §42. Wording: "designed to support applicable data-protection
// requirements" -- no compliance claims.
export default async function PrivacyPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login?redirectTo=/account/privacy")

  const [{ data: learners }, { data: consents }, { data: team }, { data: links }, { data: audit }, { data: emailRow }] = await Promise.all([
    supabase.from("learner_profiles").select("id, name").eq("user_id", user.id),
    supabase.from("ai_learner_consent_events").select("learner_id, action, consent_version, created_at").eq("user_id", user.id),
    supabase.from("support_team_members").select("id, learner_id, learner_name, invited_email, role, status, owner_id, member_user_id"),
    supabase.from("linked_accounts").select("id, remote_app, remote_email, scopes, created_at").eq("status", "active"),
    supabase.from("audit_log").select("id, actor_id, learner_id, action, resource, created_at").order("created_at", { ascending: false }).limit(50),
    supabase.from("email_lifecycle").select("reminders_off_at").eq("user_id", user.id).maybeSingle(),
  ])
  const remindersOn = !emailRow?.reminders_off_at
  // newsletter_subscribers is service-role only (scripts/058); read just this person's row.
  const { data: newsletterRow } = user.email
    ? await createServiceClient()
        .from("newsletter_subscribers")
        .select("unsubscribed_at")
        .eq("email", user.email.toLowerCase())
        .maybeSingle()
    : { data: null }
  const newsletterOn = !!newsletterRow && !newsletterRow.unsubscribed_at

  const names = new Map((learners ?? []).map((l) => [l.id, l.name]))
  const aiConsents = (learners ?? [])
    .map((l) => {
      const events = (consents ?? []).filter((c) => c.learner_id === l.id)
      const latest = [...events].sort((a, b) => b.created_at.localeCompare(a.created_at))[0]
      return hasActiveConsent(events) ? { learner: l, since: latest.created_at } : null
    })
    .filter((x): x is { learner: { id: string; name: string }; since: string } => x !== null)
  const grantedTeam = (team ?? []).filter((m) => m.owner_id === user.id)
  const myTeams = (team ?? []).filter((m) => m.member_user_id === user.id && m.status === "active")
  const lang = await getSiteLanguage()
  const tr = (key: MessageKey, vars?: Record<string, string | number>) => t(key, vars, lang)
  const date = (iso: string) => new Date(iso).toLocaleDateString(DATE_LOCALES[lang])

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main id="main-content" className="container mx-auto px-4 py-12 max-w-3xl space-y-8">
        <header>
          <Link href="/account" className="text-primary hover:underline text-sm">
            {tr("account.privacy.back")}
          </Link>
          <h1 className="text-4xl font-bold mt-2 mb-2">{tr("account.privacyLink")}</h1>
          <p className="text-muted-foreground">
            {tr("account.privacy.intro")}
          </p>
        </header>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{tr("account.privacy.ai.title")}</CardTitle>
            <CardDescription>{tr("account.privacy.ai.desc", { provider: aiProvider() === "anthropic" ? "Anthropic" : "Cloudflare" })}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {aiConsents.length === 0 ? (
              <p className="text-muted-foreground">{tr("account.privacy.ai.none")}</p>
            ) : (
              aiConsents.map((c) => (
                <div key={c.learner.id} className="flex flex-wrap items-center justify-between gap-2">
                  <span>{tr("account.privacy.ai.since", { name: c.learner.name, date: date(c.since) })}</span>
                  <WithdrawButton
                    label={tr("account.privacy.withdraw")}
                    url="/api/companion/consent"
                    method="POST"
                    body={{ learner_id: c.learner.id, action: "revoked" }}
                  />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{tr("account.privacy.team.title")}</CardTitle>
            <CardDescription>{tr("account.privacy.team.desc")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {grantedTeam.length === 0 && myTeams.length === 0 && <p className="text-muted-foreground">{tr("account.privacy.team.none")}</p>}
            {grantedTeam.map((m) => (
              <div key={m.id} className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  {tr(m.status === "pending" ? "account.privacy.team.grantedPending" : "account.privacy.team.granted", {
                    email: m.invited_email,
                    learner: m.learner_name,
                    role: m.role,
                  })}
                </span>
                <WithdrawButton label={tr("account.privacy.team.remove")} url={`/api/team/${m.id}`} method="DELETE" />
              </div>
            ))}
            {myTeams.map((m) => (
              <div key={m.id} className="flex flex-wrap items-center justify-between gap-2">
                <span>{tr("account.privacy.team.mine", { learner: m.learner_name, role: m.role })}</span>
                <WithdrawButton label={tr("account.privacy.team.leave")} url={`/api/team/${m.id}`} method="DELETE" />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{tr("account.privacy.nr.title")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {(links ?? []).length === 0 ? (
              <p className="text-muted-foreground">{tr("account.privacy.nr.none")}</p>
            ) : (
              (links ?? []).map((l) => (
                <div key={l.id} className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    {tr("account.privacy.nr.linked", { email: l.remote_email ?? tr("account.privacy.nr.anAccount"), date: date(l.created_at) })}
                    {(l.scopes ?? []).length > 0 ? ` (${(l.scopes as string[]).join(", ")})` : ""}
                  </span>
                  <WithdrawButton label={tr("account.privacy.nr.disconnect")} url={`/api/federation/link/${l.id}`} method="PATCH" />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{tr("account.privacy.emails.title")}</CardTitle>
            <CardDescription>{tr("account.privacy.emails.desc")}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span>{tr(remindersOn ? "account.privacy.emails.on" : "account.privacy.emails.off")}</span>
            <WithdrawButton
              label={tr(remindersOn ? "account.privacy.turnOff" : "account.privacy.turnOn")}
              url="/api/email/reminders"
              method="PUT"
              body={{ on: !remindersOn }}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{tr("account.privacy.news.title")}</CardTitle>
            <CardDescription lang="en">{NEWSLETTER_CONSENT}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span>{tr(newsletterOn ? "account.privacy.news.on" : "account.privacy.news.off")}</span>
            <WithdrawButton
              label={tr(newsletterOn ? "account.privacy.news.unsubscribe" : "account.privacy.news.subscribe")}
              url="/api/newsletter"
              method="PUT"
              body={{ on: !newsletterOn }}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{tr("account.privacy.data.title")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>
              <Link href="/export" className="text-primary hover:underline">
                {tr("account.privacy.data.export")}
              </Link>{" "}
              {tr("account.privacy.data.formats")}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{tr("account.privacy.audit.title")}</CardTitle>
            <CardDescription>{tr("account.privacy.audit.desc")}</CardDescription>
          </CardHeader>
          <CardContent className="text-sm">
            {(audit ?? []).length === 0 ? (
              <p className="text-muted-foreground">{tr("account.privacy.audit.none")}</p>
            ) : (
              <ul className="space-y-1">
                {(audit ?? []).map((a) => (
                  <li key={a.id}>
                    <span className="text-muted-foreground">{new Date(a.created_at).toLocaleString(DATE_LOCALES[lang])}</span> ·{" "}
                    {a.actor_id === user.id ? tr("account.privacy.audit.you") : tr("account.privacy.audit.member")} · {a.action}: {a.resource}
                    {a.learner_id && names.get(a.learner_id) ? ` (${names.get(a.learner_id)})` : ""}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="border-destructive/40">
          <CardHeader>
            <CardTitle className="text-lg">{tr("account.privacy.del.title")}</CardTitle>
            <CardDescription>{tr("account.privacy.del.desc")}</CardDescription>
          </CardHeader>
          <CardContent>
            <DeleteAccount email={user.email ?? ""} />
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
