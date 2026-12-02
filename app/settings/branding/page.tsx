import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Navigation } from "@/components/navigation"
import { UpgradePrompt } from "@/components/upgrade-prompt"
import { getBranding } from "@/lib/branding"
import { FEATURE_MIN_TIER, getEntitlement } from "@/lib/entitlements"
import { BrandingForm } from "./branding-form"
import { t } from "@/lib/i18n"
import { getSiteLanguage } from "@/lib/i18n/server"

export default async function BrandingSettingsPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login?redirectTo=/settings/branding")

  const allowed = (await getEntitlement(supabase, user.id)).can("branding")
  const branding = allowed ? await getBranding(supabase, user.id) : null
  const lang = await getSiteLanguage()

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main id="main-content" className="container mx-auto px-4 py-12 max-w-2xl space-y-6">
        <header>
          <h1 className="text-4xl font-bold mb-2">{t("settings.brand.title", {}, lang)}</h1>
          <p className="text-muted-foreground">{t("settings.brand.intro", {}, lang)}</p>
        </header>
        {allowed ? (
          <BrandingForm initial={branding} />
        ) : (
          <UpgradePrompt message={t("settings.brand.upsell", {}, lang)} requiredTier={FEATURE_MIN_TIER.branding} />
        )}
      </main>
    </div>
  )
}
