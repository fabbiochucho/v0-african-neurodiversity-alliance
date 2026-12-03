import { Navigation } from "@/components/navigation"
import { EarlyCheck } from "./early-check"
import { t } from "@/lib/i18n"
import { getSiteLanguage } from "@/lib/i18n/server"

export async function generateMetadata() {
  const lang = await getSiteLanguage()
  return { title: t("meta.check.title", {}, lang), description: t("meta.check.desc", {}, lang) }
}

export default function CheckPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main id="main-content" className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="max-w-2xl mx-auto">
          <EarlyCheck />
        </div>
      </main>
    </div>
  )
}
