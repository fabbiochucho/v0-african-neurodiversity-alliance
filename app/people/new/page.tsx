import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Navigation } from "@/components/navigation"
import { SupportProfileForm } from "@/components/support-profile-form"
import { t } from "@/lib/i18n"
import { getSiteLanguage } from "@/lib/i18n/server"

// Brief §7: start in ANDA without a NeuRafiki assessment.
export default async function NewSupportProfilePage(props: { searchParams: Promise<{ then?: string }> }) {
  const searchParams = await props.searchParams;
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login?redirectTo=/people/new")
  const lang = await getSiteLanguage()

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main id="main-content" className="container mx-auto px-4 py-12 max-w-2xl space-y-6">
        <header>
          <h1 className="text-4xl font-bold mb-2">{t("people.new.title", {}, lang)}</h1>
          <p className="text-muted-foreground">{t("people.new.intro", {}, lang)}</p>
        </header>
        {searchParams.then === "assessment" && (
          <p role="note" className="rounded-lg border p-3 text-sm">
            {t("people.new.assessmentNote", {}, lang)}
          </p>
        )}
        <SupportProfileForm addAssessmentNext={searchParams.then === "assessment"} />
      </main>
    </div>
  )
}
