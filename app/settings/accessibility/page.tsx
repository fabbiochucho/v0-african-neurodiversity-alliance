import { Navigation } from "@/components/navigation"
import { DisplaySettings } from "./display-settings"
import { t } from "@/lib/i18n"
import { getSiteLanguage } from "@/lib/i18n/server"

// Open to everyone: signed-out visitors' choices stay in this browser;
// signed-in users' choices also follow their account.
export default async function AccessibilitySettingsPage() {
  const lang = await getSiteLanguage()
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main id="main-content" className="container mx-auto px-4 py-12 max-w-2xl space-y-6">
        <header>
          <h1 className="text-4xl font-bold mb-2">{t("nav.displaySettings", {}, lang)}</h1>
          <p className="text-muted-foreground">{t("settings.display.intro", {}, lang)}</p>
        </header>
        <DisplaySettings />
      </main>
    </div>
  )
}
