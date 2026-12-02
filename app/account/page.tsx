import { redirect } from "next/navigation"
import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import { Navigation } from "@/components/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { SUBSCRIPTION_TIERS } from "@/lib/constants/iep"
import { getEntitlement } from "@/lib/entitlements"
import { andaEntitlementsPayload, neuRafikiLinks } from "@/lib/federation/contract"
import { getNeuRafikiPlan } from "@/lib/federation/remote"
import { getSiblingAppUrl } from "@/lib/federation/config"
import { telegramConfigured } from "@/lib/telegram"
import { TelegramLink } from "@/components/telegram-link"
import { t } from "@/lib/i18n"
import { getSiteLanguage } from "@/lib/i18n/server"

const ANDA_LABELS = { iep: "account.anda.iep", goals: "account.anda.goals", progress: "account.anda.progress", reports: "account.anda.reports", support_team: "account.anda.support_team" } as const
const NR_LABELS = { assessment: "account.nr.assessment", ai_companion: "account.nr.ai_companion", check_ins: "account.nr.check_ins", follow_up: "account.nr.follow_up" } as const

function Included({ items, lang }: { items: { label: string; on: boolean }[]; lang: string }) {
  return (
    <ul className="space-y-1 text-sm">
      {items.map((i) => (
        <li key={i.label}>
          {i.label}: <span className={i.on ? "" : "text-muted-foreground"}>{i.on ? t("account.included", {}, lang) : t("account.notOnPlan", {}, lang)}</span>
        </li>
      ))}
    </ul>
  )
}

// Brief §6: each product's plan side by side, each managed separately.
// Billing is fully separate; nothing on one side grants the other's features.
export default async function AccountPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login?redirectTo=/account")

  const [{ tier }, nr] = await Promise.all([getEntitlement(supabase, user.id), getNeuRafikiPlan(supabase, user.id)])
  const anda = andaEntitlementsPayload(tier)
  const nrUrl = getSiblingAppUrl()
  const lang = await getSiteLanguage()

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main id="main-content" className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="max-w-4xl mx-auto space-y-8">
          <header>
            <h1 className="text-4xl font-bold mb-2">{t("account.title", {}, lang)}</h1>
            <p className="text-muted-foreground">
              {/* The isolate marks keep a Latin email address in one piece inside right-to-left text. */}
              {t("account.signedInAs", { email: `\u2068${user.email ?? ""}\u2069` }, lang)}
            </p>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardDescription>ANDA</CardDescription>
                <CardTitle>{t("account.planName", { name: SUBSCRIPTION_TIERS[tier].name }, lang)}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Included lang={lang} items={(Object.keys(ANDA_LABELS) as (keyof typeof ANDA_LABELS)[]).map((k) => ({ label: t(ANDA_LABELS[k], {}, lang), on: anda.entitlements[k] }))} />
                <Button asChild>
                  <Link href="/iep/settings/subscription">{t("account.manageAnda", {}, lang)}</Link>
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardDescription>NeuRafiki</CardDescription>
                <CardTitle>
                  {nr.state === "linked" ? t("account.planName", { name: nr.plan.plan }, lang) : nr.state === "not_linked" ? t("account.notLinked", {}, lang) : t("account.notAvailable", {}, lang)}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                {nr.state === "linked" && (
                  <>
                    {nr.remoteEmail && <p className="text-muted-foreground">{t("account.linkedTo", { email: nr.remoteEmail }, lang)}</p>}
                    <Included
                      lang={lang}
                      items={(Object.keys(NR_LABELS) as (keyof typeof NR_LABELS)[]).map((k) => ({ label: t(NR_LABELS[k], {}, lang), on: nr.plan.entitlements[k] }))}
                    />
                  </>
                )}
                {nr.state === "not_linked" && <p>{t("account.nrLinkPrompt", {}, lang)}</p>}
                {nr.state === "unavailable" && <p>{t("account.nrUnreachable", {}, lang)}</p>}
                {nr.state === "disabled" && <p>{t("account.nrDisabled", {}, lang)}</p>}

                <div className="flex flex-wrap gap-2">
                  {nr.state === "not_linked" && (
                    <Button asChild>
                      <Link href="/settings/connections">{t("account.connectNr", {}, lang)}</Link>
                    </Button>
                  )}
                  {nrUrl && nr.state !== "disabled" && (
                    <Button asChild variant="outline">
                      <a href={neuRafikiLinks(nrUrl).account()}>{t("account.manageNr", {}, lang)}</a>
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {telegramConfigured() && process.env.TELEGRAM_BOT_USERNAME && (
            <Card>
              <CardHeader>
                <CardTitle>Telegram</CardTitle>
              </CardHeader>
              <CardContent>
                <TelegramLink />
              </CardContent>
            </Card>
          )}

          <nav aria-label={t("account.navLabel", {}, lang)} className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <Link href="/settings/connections" className="hover:underline">
              {t("account.connected", {}, lang)}
            </Link>
            <Link href="/account/privacy" className="hover:underline">
              {t("account.privacyLink", {}, lang)}
            </Link>
            <Link href="/settings/accessibility" className="hover:underline">
              {t("nav.displaySettings", {}, lang)}
            </Link>
          </nav>
        </div>
      </main>
    </div>
  )
}
