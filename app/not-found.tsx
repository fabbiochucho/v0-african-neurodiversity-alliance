import Link from "next/link"
import { Navigation } from "@/components/navigation"
import { EmptyState } from "@/components/empty-state"
import { t } from "@/lib/i18n"
import { getSiteLanguage } from "@/lib/i18n/server"

export default async function NotFound() {
  const lang = await getSiteLanguage()
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main id="main-content" className="container mx-auto px-4 py-16 max-w-2xl">
        <EmptyState
          title={t("notFound.title", {}, lang)}
          description={t("notFound.description", {}, lang)}
          actions={[
            { label: t("common.goDashboard", {}, lang), href: "/dashboard" },
            { label: t("common.home", {}, lang), href: "/" },
          ]}
        />
        <p className="mt-6 text-center text-sm text-muted-foreground">
          {t("notFound.lookingFor", {}, lang)}{" "}
          <Link href="/directory" className="text-primary underline underline-offset-2">
            {t("nav.findSupport", {}, lang)}
          </Link>
        </p>
      </main>
    </div>
  )
}
