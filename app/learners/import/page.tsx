import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Navigation } from "@/components/navigation"
import { UpgradePrompt } from "@/components/upgrade-prompt"
import { FEATURE_MIN_TIER, getEntitlement } from "@/lib/entitlements"
import { BulkImport } from "./bulk-import"
import { t } from "@/lib/i18n"
import { getSiteLanguage } from "@/lib/i18n/server"

export default async function BulkImportPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login?redirectTo=/learners/import")

  const lang = await getSiteLanguage()
  const entitlement = await getEntitlement(supabase, user.id)
  const { count } = await supabase.from("learner_profiles").select("id", { count: "exact", head: true }).eq("user_id", user.id)

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main id="main-content" className="container mx-auto px-4 py-12 max-w-3xl space-y-6">
        <header>
          <h1 className="text-4xl font-bold mb-2">{t("import.title", {}, lang)}</h1>
          <p className="text-muted-foreground">{t("import.intro", {}, lang)}</p>
        </header>
        {entitlement.can("bulk_enrollment") ? (
          <BulkImport remaining={Math.max(0, entitlement.learnerLimit - (count ?? 0))} limit={entitlement.learnerLimit} />
        ) : (
          <UpgradePrompt message={t("import.upgrade", {}, lang)} requiredTier={FEATURE_MIN_TIER.bulk_enrollment} />
        )}
      </main>
    </div>
  )
}
