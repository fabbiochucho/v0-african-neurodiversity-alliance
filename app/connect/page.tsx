import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { verifySiblingLinkToken } from "@/lib/federation/jwt"
import { describeScope } from "@/lib/federation/config"
import { Navigation } from "@/components/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ConnectActions } from "./connect-actions"
import { t, type MessageKey } from "@/lib/i18n"
import { getSiteLanguage } from "@/lib/i18n/server"

function ConnectErrorCard({ message, lang }: { message: string; lang: string }) {
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main id="main-content">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="max-w-lg mx-auto">
          <Card>
            <CardHeader>
              <CardTitle>{t("connect.errorTitle", {}, lang)}</CardTitle>
              <CardDescription>{message}</CardDescription>
            </CardHeader>
          </Card>
        </div>
      </div>
      </main>
    </div>
  )
}

// Receives a /connect?token=... redirect from NeuRafiki when a user there
// clicks "Connect to Alliance". Verifies the token was really signed by Neu
// Rafiki, then shows a consent screen before creating the linked_accounts row.
export default async function ConnectPage(props: { searchParams: Promise<{ token?: string }> }) {
  const searchParams = await props.searchParams;
  const token = searchParams.token
  const lang = await getSiteLanguage()

  if (!token) {
    return <ConnectErrorCard message={t("connect.missingToken", {}, lang)} lang={lang} />
  }

  let payload
  try {
    payload = await verifySiblingLinkToken(token)
  } catch {
    return (
      <ConnectErrorCard message={t("connect.invalidToken", {}, lang)} lang={lang} />
    )
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect(`/auth/login?redirect=${encodeURIComponent(`/connect?token=${token}`)}`)
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main id="main-content">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="max-w-lg mx-auto">
          <Card>
            <CardHeader>
              <CardTitle>{t("connect.title", {}, lang)}</CardTitle>
              <CardDescription>
                {t("connect.question", { email: payload.email }, lang)}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <p className="text-sm font-medium mb-2">{t("connect.allows", {}, lang)}</p>
                <ul className="space-y-2 text-sm text-muted-foreground list-disc list-inside">
                  {payload.scopes.map((scope) => {
                    // Falls back to the English description for a scope without a message key.
                    const key = `connect.scope.${scope}`
                    const text = t(key as MessageKey, {}, lang)
                    return <li key={scope}>{text === key ? describeScope(scope) : text}</li>
                  })}
                </ul>
              </div>
              <p className="text-xs text-muted-foreground">
                {t("connect.revoke", {}, lang)}
              </p>
              <ConnectActions token={token} />
            </CardContent>
          </Card>
        </div>
      </div>
      </main>
    </div>
  )
}
