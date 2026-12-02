import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import { Navigation } from "@/components/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { getActiveLink } from "@/lib/federation/remote"
import { isFederationEnabled } from "@/lib/federation/config"
import { ImportChooser } from "./import-chooser"
import { t } from "@/lib/i18n"
import { getSiteLanguage } from "@/lib/i18n/server"

// "Continue to ANDA" handoff from NeuRafiki (brief §14, §47):
// /welcome/from-neurafiki?assessment=<assessment id>
export default async function FromNeuRafikiPage(props: { searchParams: Promise<{ assessment?: string }> }) {
  const searchParams = await props.searchParams;
  const assessment = typeof searchParams.assessment === "string" ? searchParams.assessment.slice(0, 100) : ""
  const back = `/welcome/from-neurafiki${assessment ? `?assessment=${encodeURIComponent(assessment)}` : ""}`

  const lang = await getSiteLanguage()
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  let body: React.ReactNode
  if (!user) {
    body = (
      <>
        <p>{t("welcome.intro", {}, lang)}</p>
        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href={`/auth/sign-up?redirectTo=${encodeURIComponent(back)}`}>{t("welcome.createAccount", {}, lang)}</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={`/auth/login?redirectTo=${encodeURIComponent(back)}`}>{t("ask.signIn", {}, lang)}</Link>
          </Button>
        </div>
      </>
    )
  } else if (!isFederationEnabled()) {
    body = <p>{t("welcome.notEnabled", {}, lang)}</p>
  } else if (!(await getActiveLink(supabase, user.id))) {
    body = (
      <>
        <p>{t("welcome.connectFirst", {}, lang)}</p>
        <Button asChild>
          <Link href="/settings/connections">{t("welcome.connectButton", {}, lang)}</Link>
        </Button>
      </>
    )
  } else {
    const { data: learners } = await supabase.from("learner_profiles").select("id, name").eq("user_id", user.id).order("name")
    body = <ImportChooser assessmentId={assessment || null} learners={learners ?? []} />
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main id="main-content" className="container mx-auto px-4 py-12 max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">{t("welcome.title", {}, lang)}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            {body}
            <p className="text-xs text-muted-foreground">{t("welcome.summaryOnly", {}, lang)}</p>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
