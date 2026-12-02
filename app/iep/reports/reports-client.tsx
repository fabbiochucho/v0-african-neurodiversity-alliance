"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Navigation } from "@/components/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Icons } from "@/lib/icons"
import { createClient } from "@/lib/supabase/client"
import { UpgradePrompt } from "@/components/upgrade-prompt"
import { FEATURE_MIN_TIER } from "@/lib/entitlements"
import type { Branding } from "@/lib/branding"
import type { LearnerProfile, Report } from "@/lib/types/iep"
import { calmMessage } from "@/lib/calm"
import { useLang, useT } from "@/components/language-provider"

const DATE_LOCALES = { en: "en-GB", fr: "fr-FR", pt: "pt-PT" } as const

type ReportRow = Report & { learner_profiles: { name: string } | null }

export function ReportsClient({
  canGenerate,
  canEmail,
  branding,
}: {
  canGenerate: boolean
  canEmail: boolean
  branding: Branding | null
}) {
  const router = useRouter()
  const tr = useT()
  const lang = useLang()
  const [learners, setLearners] = useState<LearnerProfile[]>([])
  const [reports, setReports] = useState<ReportRow[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedLearner, setSelectedLearner] = useState<string>("")
  const [reportType, setReportType] = useState<"monthly" | "quarterly">("monthly")
  const [reportPeriod, setReportPeriod] = useState("")
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [emailDrafts, setEmailDrafts] = useState<Record<string, string>>({})
  const [sendingReportId, setSendingReportId] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      try {
        const supabase = createClient()
        const {
          data: { user },
        } = await supabase.auth.getUser()

        if (!user) {
          router.push("/auth/login")
          return
        }

        const [learnersRes, reportsRes] = await Promise.all([fetch("/api/iep/learner"), fetch("/api/reports")])
        const learnersData = await learnersRes.json()
        const reportsData = await reportsRes.json()
        setLearners(Array.isArray(learnersData) ? learnersData : [])
        setReports(Array.isArray(reportsData) ? reportsData : [])
      } catch {
        setError(tr("iepapp.r.loadFailed"))
      } finally {
        setLoading(false)
      }
    }
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleGenerate = async () => {
    if (!selectedLearner || !reportPeriod) return
    setGenerating(true)
    setError(null)

    try {
      const res = await fetch("/api/reports/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          learner_id: selectedLearner,
          report_type: reportType,
          report_period: reportPeriod,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || tr("iepapp.r.generateFailed"))

      const learnerName = learners.find((l) => l.id === selectedLearner)?.name
      setReports((prev) => [{ ...data, learner_profiles: { name: learnerName || "" } }, ...prev])
      setReportPeriod("")
    } catch (err) {
      setError(calmMessage(err, tr("state.saveFailed")))
    } finally {
      setGenerating(false)
    }
  }

  const handleSendEmail = async (reportId: string) => {
    const recipientEmail = emailDrafts[reportId]
    if (!recipientEmail) return
    setSendingReportId(reportId)
    setError(null)

    try {
      const res = await fetch("/api/reports/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ report_id: reportId, recipient_email: recipientEmail }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || tr("iepapp.r.sendFailed"))

      setReports((prev) =>
        prev.map((r) => (r.id === reportId ? { ...r, email_sent: true, email_sent_at: new Date().toISOString() } : r)),
      )
    } catch (err) {
      setError(calmMessage(err, tr("state.saveFailed")))
    } finally {
      setSendingReportId(null)
    }
  }

  const [createFirstBefore, createFirstAfter] = tr("iepapp.r.createFirst").split("{link}")

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main id="main-content">

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="max-w-4xl mx-auto">
          <div className="mb-10">
            <Link href="/dashboard" className="inline-flex items-center gap-2 text-primary hover:underline mb-4">
              <Icons.ArrowLeft className="h-4 w-4" />
              {tr("iepapp.backToDashboard")}
            </Link>
            <h1 className="text-4xl font-bold text-balance mb-2">{tr("iepapp.r.title")}</h1>
            <p className="text-muted-foreground">{tr("iepapp.r.intro")}</p>
          </div>

          {!canGenerate && (
            <div className="mb-8">
              <UpgradePrompt
                message={tr("iepapp.r.upgrade")}
                requiredTier={FEATURE_MIN_TIER.reports}
              />
            </div>
          )}

          {canGenerate && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>{tr("iepapp.r.newTitle")}</CardTitle>
              <CardDescription>{tr("iepapp.r.newDesc")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Select value={selectedLearner} onValueChange={setSelectedLearner}>
                  <SelectTrigger>
                    <SelectValue placeholder={tr("iepapp.r.selectLearner")} />
                  </SelectTrigger>
                  <SelectContent>
                    {learners.map((learner) => (
                      <SelectItem key={learner.id} value={learner.id}>
                        {learner.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={reportType} onValueChange={(v) => setReportType(v as "monthly" | "quarterly")}>
                  <SelectTrigger>
                    <SelectValue placeholder={tr("iepapp.r.reportType")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="monthly">{tr("iepapp.r.monthly")}</SelectItem>
                    <SelectItem value="quarterly">{tr("iepapp.r.quarterly")}</SelectItem>
                  </SelectContent>
                </Select>

                <Input
                  placeholder={tr("iepapp.r.periodPlaceholder")}
                  value={reportPeriod}
                  onChange={(e) => setReportPeriod(e.target.value)}
                />
              </div>

              {error && <p className="text-sm text-destructive">{error}</p>}

              <Button
                onClick={handleGenerate}
                disabled={generating || !selectedLearner || !reportPeriod || learners.length === 0}
                className="bg-primary hover:bg-primary/90"
              >
                {generating ? tr("iepapp.r.generating") : tr("iepapp.r.generate")}
              </Button>
              {learners.length === 0 && !loading && (
                <p className="text-sm text-muted-foreground">
                  {createFirstBefore}
                  <Link href="/iep/generate" className="text-primary hover:underline">
                    {tr("iepapp.r.generator")}
                  </Link>
                  {createFirstAfter}
                </p>
              )}
            </CardContent>
          </Card>
          )}

          <div className="space-y-4">
            {loading ? (
              <p className="text-muted-foreground text-center py-8">{tr("iepapp.r.loading")}</p>
            ) : reports.length === 0 ? (
              <Card>
                <CardContent className="p-12 text-center">
                  <Icons.FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">{tr("iepapp.r.noneTitle")}</h3>
                  <p className="text-muted-foreground">{tr("iepapp.r.noneText")}</p>
                </CardContent>
              </Card>
            ) : (
              reports.map((report) => (
                <Card key={report.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <CardTitle className="text-lg capitalize">
                          {tr("iepapp.r.cardTitle", {
                            type:
                              report.report_type === "monthly"
                                ? tr("iepapp.r.monthly")
                                : report.report_type === "quarterly"
                                  ? tr("iepapp.r.quarterly")
                                  : (report.report_type ?? ""),
                            name: report.learner_profiles?.name || tr("iepapp.r.learner"),
                          })}
                        </CardTitle>
                        <CardDescription>
                          {report.report_period} &middot; {new Date(report.created_at).toLocaleDateString(DATE_LOCALES[lang])}
                        </CardDescription>
                      </div>
                      {report.email_sent ? (
                        <Badge className="bg-primary/10 text-primary">{tr("iepapp.r.emailed")}</Badge>
                      ) : (
                        <Badge variant="outline">{tr("iepapp.r.notSent")}</Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {branding && (branding.logoUrl || branding.orgName) && (
                      <div
                        className="flex items-center gap-3 rounded-lg px-4 py-2 text-white"
                        style={{ background: branding.accentColor ?? "#2a7a69" }}
                      >
                        {branding.logoUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={branding.logoUrl} alt="" className="max-h-8 rounded bg-white p-0.5" />
                        )}
                        {branding.orgName && <span className="font-semibold">{branding.orgName}</span>}
                      </div>
                    )}
                    <pre className="whitespace-pre-wrap text-sm bg-muted/50 p-4 rounded-lg max-h-64 overflow-y-auto">
                      {report.content}
                    </pre>
                    {canEmail ? (
                    <div className="flex flex-col sm:flex-row gap-2">
                      <Input
                        placeholder="recipient@example.com"
                        value={emailDrafts[report.id] || ""}
                        onChange={(e) => setEmailDrafts((prev) => ({ ...prev, [report.id]: e.target.value }))}
                      />
                      <Button
                        variant="outline"
                        className="bg-transparent"
                        disabled={sendingReportId === report.id || !emailDrafts[report.id]}
                        onClick={() => handleSendEmail(report.id)}
                      >
                        <Icons.Mail className="h-4 w-4 mr-2" />
                        {sendingReportId === report.id ? tr("iepapp.r.sending") : tr("iepapp.r.sendEmail")}
                      </Button>
                    </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        {tr("iepapp.r.emailPro")}{" "}
                        <Link href="/iep/settings/subscription" className="text-primary hover:underline">
                          {tr("iepapp.r.seePlans")}
                        </Link>
                      </p>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      </div>
      </main>
    </div>
  )
}
