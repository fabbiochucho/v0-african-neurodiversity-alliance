import { Navigation } from "@/components/navigation"
import { getSiblingAppUrl, isFederationEnabled } from "@/lib/federation/config"
import { AdultCheck } from "./adult-check"
import { t } from "@/lib/i18n"
import { getSiteLanguage } from "@/lib/i18n/server"

export async function generateMetadata() {
  const lang = await getSiteLanguage()
  return { title: t("meta.checkAdult.title", {}, lang), description: t("meta.checkAdult.desc", {}, lang) }
}

export default function AdultCheckPage() {
  const neuRafiki = isFederationEnabled() ? getSiblingAppUrl() : null
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main id="main-content" className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="max-w-2xl mx-auto">
          <AdultCheck neuRafikiUrl={neuRafiki} />
        </div>
      </main>
    </div>
  )
}
