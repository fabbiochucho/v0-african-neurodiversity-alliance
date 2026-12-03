import Link from "next/link"
import { Navigation } from "@/components/navigation"
import { t } from "@/lib/i18n"
import { getSiteLanguage } from "@/lib/i18n/server"

export async function generateMetadata() {
  return { title: t("meta.newsletter.title", {}, await getSiteLanguage()), robots: { index: false } }
}

export default async function NewsletterPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams
  const done = status === "unsubscribed"
  const lang = await getSiteLanguage()
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main id="main-content" className="container mx-auto max-w-xl px-4 py-16 space-y-4">
        <h1 className="text-3xl font-bold">{t(done ? "newsletter.doneTitle" : "newsletter.failTitle", {}, lang)}</h1>
        <p className="text-muted-foreground">
          {t(done ? "newsletter.doneText" : "newsletter.failText", {}, lang)}
        </p>
        <p>
          <Link href="/account/privacy" className="text-primary underline">
            {t("newsletter.settings", {}, lang)}
          </Link>
        </p>
      </main>
    </div>
  )
}
