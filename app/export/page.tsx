import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Navigation } from "@/components/navigation"
import { UpgradePrompt } from "@/components/upgrade-prompt"
import { FEATURE_MIN_TIER, getEntitlement } from "@/lib/entitlements"
import { PERSONAL_EXPORT_TABLES } from "@/lib/data-export"
import { t as translate, type MessageKey } from "@/lib/i18n"
import { getSiteLanguage } from "@/lib/i18n/server"

export default async function ExportPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login?redirectTo=/export")

  const entitlement = await getEntitlement(supabase, user.id)
  const orgWide = entitlement.can("data_export")
  const csv = entitlement.can("csv_export")
  const lang = await getSiteLanguage()
  const tr = (key: MessageKey) => translate(key, {}, lang)

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main id="main-content" className="container mx-auto px-4 py-12 max-w-2xl space-y-6">
        <header>
          <h1 className="text-4xl font-bold mb-2">{tr("export.title")}</h1>
          <p className="text-muted-foreground">
            {tr("export.intro")} {tr("export.introMore")}
          </p>
        </header>
        <ul className="space-y-2 text-sm">
          <li>
            <a href="/api/export?format=json" className="text-primary hover:underline">
              {tr("export.all")}
            </a>
          </li>
          {csv && PERSONAL_EXPORT_TABLES.map((t) => (
            <li key={t}>
              <a href={`/api/export?format=csv&table=${t}`} className="text-primary hover:underline capitalize">
                {tr(`export.table.${t}`)}
              </a>
            </li>
          ))}
          {orgWide && (
            <li>
              <a href="/api/export?format=csv&table=team" className="text-primary hover:underline">
                {tr("export.team")}
              </a>
            </li>
          )}
        </ul>
        {!csv && (
          <UpgradePrompt
            message={tr("export.upsellCsv")}
            requiredTier={FEATURE_MIN_TIER.csv_export}
          />
        )}
        {csv && !orgWide && (
          <UpgradePrompt
            message={tr("export.upsellOrg")}
            requiredTier={FEATURE_MIN_TIER.data_export}
          />
        )}
      </main>
    </div>
  )
}
