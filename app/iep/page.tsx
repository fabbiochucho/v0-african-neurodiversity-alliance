// IEP Tracker Main Hub

import { Navigation } from "@/components/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Icons } from "@/lib/icons"
import Link from "next/link"
import { SUBSCRIPTION_TIERS } from "@/lib/constants/iep"
import type { SubscriptionTier } from "@/lib/types/iep"
import { t } from "@/lib/i18n"
import { getSiteLanguage } from "@/lib/i18n/server"

export default async function IEPTrackerPage() {
  const lang = await getSiteLanguage()
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main id="main-content">

      {/* Hero Section */}
      <section className="page-hero overflow-hidden">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-32">
          <div className="max-w-4xl mx-auto text-center">
            <Badge variant="secondary" className="mb-6 text-sm font-medium">
              {t("iep.badge", {}, lang)}
            </Badge>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-balance mb-6">
              ANDA <span className="text-primary">NeuroCare</span>
            </h1>
            <p className="text-xl text-muted-foreground text-pretty mb-8 max-w-3xl mx-auto leading-relaxed">
              {t("iep.intro", {}, lang)}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Button size="lg" asChild className="text-lg px-8 py-6 bg-primary hover:bg-primary/90">
                <Link href="/dashboard">
                  {t("iep.goDashboard", {}, lang)} <Icons.ArrowRight className="rtl:rotate-180 ms-2 h-5 w-5" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild className="text-lg px-8 py-6 bg-transparent">
                <Link href="/iep/generate">{t("iep.createNew", {}, lang)}</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-20 bg-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl lg:text-4xl font-bold text-balance mb-4">{t("iep.featuresTitle", {}, lang)}</h2>
            <p className="text-xl text-muted-foreground text-pretty max-w-3xl mx-auto">
              {t("iep.featuresText", {}, lang)}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Plan builder */}
            <Card className="group transition-colors border-2 hover:border-primary/20">
              <CardHeader>
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                  <Icons.FileText className="h-6 w-6 text-primary" />
                </div>
                <CardTitle>{t("iep.builder.title", {}, lang)}</CardTitle>
                <CardDescription>
                  {t("iep.builder.text", {}, lang)}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="ghost" asChild className="w-full justify-between">
                  <Link href="/iep/generate">
                    {t("iep.builder.cta", {}, lang)} <Icons.ArrowRight className="rtl:rotate-180 h-4 w-4" />
                  </Link>
                </Button>
              </CardContent>
            </Card>

            {/* Progress Tracking */}
            <Card className="group transition-colors border-2 hover:border-terracotta/20">
              <CardHeader>
                <div className="w-12 h-12 bg-terracotta/10 rounded-lg flex items-center justify-center mb-4 group-hover:bg-terracotta/20 transition-colors">
                  <Icons.TrendingUp className="h-6 w-6 text-terracotta" />
                </div>
                <CardTitle>{t("iep.progress.title", {}, lang)}</CardTitle>
                <CardDescription>
                  {t("iep.progress.text", {}, lang)}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="ghost" asChild className="w-full justify-between">
                  <Link href="/dashboard">
                    {t("iep.progress.cta", {}, lang)} <Icons.ArrowRight className="rtl:rotate-180 h-4 w-4" />
                  </Link>
                </Button>
              </CardContent>
            </Card>

            {/* Automated Reports */}
            <Card className="group transition-colors border-2 hover:border-terracotta/20">
              <CardHeader>
                <div className="w-12 h-12 bg-terracotta/10 rounded-lg flex items-center justify-center mb-4 group-hover:bg-terracotta/20 transition-colors">
                  <Icons.Mail className="h-6 w-6 text-terracotta" />
                </div>
                <CardTitle>{t("iep.reports.title", {}, lang)}</CardTitle>
                <CardDescription>
                  {t("iep.reports.text", {}, lang)}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="ghost" asChild className="w-full justify-between">
                  <Link href="/iep/reports">
                    {t("iep.reports.cta", {}, lang)} <Icons.ArrowRight className="rtl:rotate-180 h-4 w-4" />
                  </Link>
                </Button>
              </CardContent>
            </Card>

          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-20 bg-muted/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl lg:text-4xl font-bold text-balance mb-4">{t("iep.plansTitle", {}, lang)}</h2>
            <p className="text-xl text-muted-foreground text-pretty max-w-3xl mx-auto">
              {t("iep.plansText", {}, lang)}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {(Object.keys(SUBSCRIPTION_TIERS) as SubscriptionTier[]).map((tier) => {
              const plan = SUBSCRIPTION_TIERS[tier]
              return (
                <Card key={tier} className="border-2">
                  <CardHeader>
                    <CardTitle>{t(`iep.tier.${tier}`, {}, lang)}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div>
                      <div className="text-3xl font-bold">${plan.price}</div>
                      <div className="text-sm text-muted-foreground">{t(plan.period === "year" ? "iep.perYear" : plan.period ? "iep.perMonth" : "iep.tier.free", {}, lang)}</div>
                    </div>
                    {/* Feature list comes from lib/entitlements.ts, in English only. */}
                    <ul lang="en" className="space-y-2 text-sm">
                      {plan.features.map((feature) => (
                        <li key={feature} className="flex items-start gap-2">
                          <Icons.Check className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                          {feature}
                        </li>
                      ))}
                    </ul>
                    <Button variant="outline" className="w-full bg-transparent" asChild>
                      <Link href="/iep/settings/subscription">{t(plan.price ? "iep.choosePlan" : "iep.getStarted", {}, lang)}</Link>
                    </Button>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>
      </section>
      </main>
    </div>
  )
}
