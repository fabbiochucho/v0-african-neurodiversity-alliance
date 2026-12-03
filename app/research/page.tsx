"use client"

import { t } from "@/lib/i18n"
import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Navigation } from "@/components/navigation"
import { useT } from "@/components/language-provider"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Search, BookOpen, ExternalLink, FlaskConical } from "lucide-react"

interface Paper {
  id: string
  title: string
  authors: string
  journal: string
  year: number | null
  summary: string
  url: string
  countryFocus: string
  verified: boolean
}

interface Initiative {
  id: string
  name: string
  institution: string
  description: string
  url: string
  verified: boolean
}

const emptySubmission = {
  title: "",
  authors: "",
  journal: "",
  year: "",
  summary: "",
  url: "",
  submittedByEmail: "",
}

export default function ResearchPage() {
  const tr = useT()
  const [papers, setPapers] = useState<Paper[]>([])
  const [initiatives, setInitiatives] = useState<Initiative[]>([])
  const [loading, setLoading] = useState(true)
  // What went wrong, if anything: the list did not load, or a suggestion or rating did not save.
  const [failed, setFailed] = useState<"" | "load" | "save">("")
  const [searchTerm, setSearchTerm] = useState("")

  const [submitOpen, setSubmitOpen] = useState(false)
  const [submission, setSubmission] = useState(emptySubmission)
  const [submitting, setSubmitting] = useState(false)
  const [submitDone, setSubmitDone] = useState(false)

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const [{ data: paperRows, error }, { data: initiativeRows }] = await Promise.all([
        supabase.from("research_papers").select("*").eq("is_published", true).order("year", { ascending: false }),
        supabase.from("research_initiatives").select("*").eq("is_published", true),
      ])

      setPapers(
        (paperRows || []).map((r) => ({
          id: r.id,
          title: r.title,
          authors: r.authors || "",
          journal: r.journal || "",
          year: r.year,
          summary: r.summary || "",
          url: r.url || "",
          countryFocus: r.country_focus || "",
          verified: r.verified || false,
        })),
      )
      setInitiatives(
        (initiativeRows || []).map((r) => ({
          id: r.id,
          name: r.name,
          institution: r.institution || "",
          description: r.description || "",
          url: r.url || "",
          verified: r.verified || false,
        })),
      )
      setLoading(false)
      if (error) setFailed("load")
    }
    load()
  }, [])

  async function handleSubmit() {
    if (!submission.title.trim()) return
    setSubmitting(true)
    const supabase = createClient()
    const { error } = await supabase.from("research_paper_submissions").insert({
      title: submission.title.trim(),
      authors: submission.authors.trim() || null,
      journal: submission.journal.trim() || null,
      year: submission.year ? Number(submission.year) : null,
      summary: submission.summary.trim() || null,
      url: submission.url.trim() || null,
      submitted_by_email: submission.submittedByEmail.trim() || null,
    })
    setSubmitting(false)
    setFailed(error ? "save" : "")
    if (!error) {
      setSubmitDone(true)
      setSubmission(emptySubmission)
    }
  }

  const filteredPapers = papers.filter(
    (p) =>
      p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.authors.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.countryFocus.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main id="main-content">

      {/* Hero Section */}
      <section className="page-hero py-16 lg:py-20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto text-center">
            <Badge variant="secondary" className="mb-6">
              {tr("research.badge")}
            </Badge>
            <h1 className="text-4xl sm:text-5xl font-bold text-balance mb-6">
              {tr("research.heroBefore")} <span className="text-primary">{tr("research.heroHighlight")}</span> {tr("research.heroAfter")}
            </h1>
            <p className="text-xl text-muted-foreground text-pretty mb-8 max-w-3xl mx-auto">
              {tr("research.heroText")}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button
                size="lg"
                variant="outline"
                className="text-lg px-8 py-6 bg-transparent"
                onClick={() => {
                  setSubmission(emptySubmission)
                  setSubmitDone(false)
                  setSubmitOpen(true)
                }}
              >
                {tr("research.submitResearch")}
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Link to the daily open-access feed on /news */}
      <section className="py-6 border-b">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-pretty">
            <span className="font-semibold">{tr("research.dailyTitle")}</span> {tr("research.dailyText")}
          </p>
          <Button variant="outline" size="sm" asChild>
            <a href="/news#research">
              {tr("research.seeLatest")} <ExternalLink className="h-4 w-4 ms-2" aria-hidden="true" />
            </a>
          </Button>
        </div>
      </section>

      {/* Research Stats */}
      <section className="py-8 bg-background border-b">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-primary">{papers.length}</div>
              <div className="text-sm text-muted-foreground">{tr("research.statStudies")}</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-terracotta">
                {new Set(papers.map((p) => p.journal).filter(Boolean)).size}
              </div>
              <div className="text-sm text-muted-foreground">{tr("research.statJournals")}</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-terracotta">
                {new Set(papers.flatMap((p) => p.countryFocus.split(",").map((c) => c.trim())).filter(Boolean)).size}
              </div>
              <div className="text-sm text-muted-foreground">{tr("research.statCountries")}</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-primary">{initiatives.length}</div>
              <div className="text-sm text-muted-foreground">{tr("research.statInitiatives")}</div>
            </div>
          </div>
        </div>
      </section>

      {/* Search */}
      <section className="py-8 bg-background border-b">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative max-w-md">
            <Search className="absolute start-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={tr("research.searchPlaceholder")}
              className="ps-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      </section>

      {/* Published Research */}
      <section className="py-12">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold mb-4">{tr("research.published")}</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              {tr("research.publishedText")}
            </p>
          </div>

          {failed === "load" ? (
            <p role="alert" className="text-center text-destructive">
              {tr("state.loadFailed")}{" "}
              <button type="button" className="underline" onClick={() => window.location.reload()}>
                {tr("state.tryAgain")}
              </button>
            </p>
          ) : loading ? (
            <p className="text-center text-muted-foreground">{tr("research.loading")}</p>
          ) : filteredPapers.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <BookOpen className="h-10 w-10 mx-auto mb-4 opacity-50" />
              <p className="font-medium mb-1">{tr("research.noneFound")}</p>
              <p className="text-sm">{tr("research.noneFoundText")}</p>
            </div>
          ) : (
            <div className="space-y-6">
              {filteredPapers.map((paper) => (
                <Card key={paper.id} className="group transition-colors">
                  <CardContent className="p-6">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between flex-wrap gap-2">
                        <div className="flex gap-2 flex-wrap">
                          {paper.countryFocus && <Badge variant="outline">{paper.countryFocus}</Badge>}
                          {paper.verified && <Badge variant="secondary">{tr("dir.verified")}</Badge>}
                        </div>
                        {paper.year && <div className="text-sm text-muted-foreground">{paper.year}</div>}
                      </div>

                      <div lang="en">
                        <h3 className="text-xl font-semibold group-hover:text-primary transition-colors mb-2">
                          {paper.title}
                        </h3>
                        {paper.authors && <div className="text-sm text-muted-foreground mb-1">{paper.authors}</div>}
                        {paper.journal && <div className="text-sm font-medium text-terracotta mb-3">{paper.journal}</div>}
                        <p className="text-muted-foreground text-sm leading-relaxed">{paper.summary}</p>
                      </div>

                      <div className="flex items-center justify-end pt-4 border-t">
                        <Button size="sm" disabled={!paper.url} asChild={Boolean(paper.url)}>
                          {paper.url ? (
                            <a href={paper.url} target="_blank" rel="noopener noreferrer">
                              <ExternalLink className="h-4 w-4 me-2" aria-hidden="true" />
                              {tr("research.viewPaper")}
                            </a>
                          ) : (
                            <span>{tr("research.viewPaper")}</span>
                          )}
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Research Initiatives */}
      <section className="py-12 bg-muted/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold mb-4">{tr("research.initiatives")}</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              {tr("research.initiativesText")}
            </p>
          </div>

          {loading ? null : initiatives.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <FlaskConical className="h-10 w-10 mx-auto mb-4 opacity-50" />
              <p className="font-medium mb-1">{tr("research.noInitiatives")}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {initiatives.map((init) => (
                <Card key={init.id} className=" transition-colors">
                  <CardHeader>
                    <div className="flex items-center gap-2 mb-1">
                      <FlaskConical className="h-5 w-5 text-primary" />
                      {init.verified && (
                        <Badge variant="secondary" className="text-xs">
                          {tr("dir.verified")}
                        </Badge>
                      )}
                    </div>
                    <CardTitle lang="en">{init.name}</CardTitle>
                    {init.institution && <CardDescription lang="en">{init.institution}</CardDescription>}
                  </CardHeader>
                  <CardContent>
                    <p lang="en" className="text-sm text-muted-foreground mb-4">{init.description}</p>
                    <Button size="sm" variant="outline" disabled={!init.url} asChild={Boolean(init.url)}>
                      {init.url ? (
                        <a href={init.url} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="h-4 w-4 me-2" aria-hidden="true" />
                          {tr("research.visitSite")}
                        </a>
                      ) : (
                        <span>{tr("research.visitSite")}</span>
                      )}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 lg:py-20 bg-loom text-loom-foreground">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl lg:text-4xl font-bold text-balance mb-4">
            {tr("research.ctaTitle")}
          </h2>
          <p className="text-xl opacity-90 text-pretty mb-8 max-w-2xl mx-auto">
            {tr("research.ctaText")}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              size="lg"
              variant="secondary"
              className="text-lg px-8 py-6"
              onClick={() => {
                setSubmission(emptySubmission)
                setSubmitDone(false)
                setSubmitOpen(true)
              }}
            >
              {tr("research.submitResearch")}
            </Button>
          </div>
        </div>
      </section>

      {/* Submit dialog */}
      <Dialog open={submitOpen} onOpenChange={setSubmitOpen}>
        <DialogContent>
          {submitDone ? (
            <>
              <DialogHeader>
                <DialogTitle>{tr("dir.thanks")}</DialogTitle>
                <DialogDescription>
                  {tr("research.thanksText")}
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button onClick={() => setSubmitOpen(false)}>{tr("dir.close")}</Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>{tr("research.submitResearch")}</DialogTitle>
                <DialogDescription>{tr("research.reviewedNote")}</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="rp-title">{tr("research.titleRequired")}</Label>
                  <Input
                    id="rp-title"
                    value={submission.title}
                    onChange={(e) => setSubmission({ ...submission, title: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="rp-authors">{tr("research.authors")}</Label>
                  <Input
                    id="rp-authors"
                    value={submission.authors}
                    onChange={(e) => setSubmission({ ...submission, authors: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="rp-journal">{tr("research.journal")}</Label>
                    <Input
                      id="rp-journal"
                      value={submission.journal}
                      onChange={(e) => setSubmission({ ...submission, journal: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="rp-year">{tr("research.year")}</Label>
                    <Input
                      id="rp-year"
                      type="number"
                      value={submission.year}
                      onChange={(e) => setSubmission({ ...submission, year: e.target.value })}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="rp-summary">{tr("research.summary")}</Label>
                  <Textarea
                    id="rp-summary"
                    value={submission.summary}
                    onChange={(e) => setSubmission({ ...submission, summary: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="rp-url">{tr("research.doiOrUrl")}</Label>
                  <Input
                    id="rp-url"
                    value={submission.url}
                    onChange={(e) => setSubmission({ ...submission, url: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="rp-email">{tr("research.yourEmail")}</Label>
                  <Input
                    id="rp-email"
                    value={submission.submittedByEmail}
                    onChange={(e) => setSubmission({ ...submission, submittedByEmail: e.target.value })}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setSubmitOpen(false)}>
                  {tr("dir.cancel")}
                </Button>
                {failed === "save" && (
                  <p role="alert" className="w-full text-sm text-destructive">
                    {t("state.saveFailed")}
                  </p>
                )}
                <Button onClick={handleSubmit} disabled={submitting || !submission.title.trim()}>
                  {submitting ? tr("dir.submitting") : tr("dir.submit")}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
      </main>
    </div>
  )
}
