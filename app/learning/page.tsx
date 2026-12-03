"use client"

import { t } from "@/lib/i18n"
import { DiscoveredList } from "@/components/discovered-list"
import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Navigation } from "@/components/navigation"
import { useT } from "@/components/language-provider"
import type { MessageKey } from "@/lib/i18n"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Star, Search, GraduationCap, ExternalLink } from "lucide-react"

interface LearningResource {
  id: string
  title: string
  provider: string
  description: string
  format: string
  price: string
  platform: string
  url: string
  countryOrigin: string
  rating: number
  reviews: number
  verified: boolean
}

interface Row {
  id: string
  title: string
  provider: string | null
  description: string | null
  format: string
  price: string | null
  platform: string | null
  url: string | null
  country_origin: string | null
  rating: number | null
  reviews: number | null
  verified: boolean | null
}

function mapRow(row: Row): LearningResource {
  return {
    id: row.id,
    title: row.title,
    provider: row.provider || "",
    description: row.description || "",
    format: row.format,
    price: row.price || "",
    platform: row.platform || "",
    url: row.url || "",
    countryOrigin: row.country_origin || "",
    rating: row.rating || 0,
    reviews: row.reviews || 0,
    verified: row.verified || false,
  }
}

const formatLabels: Record<string, MessageKey> = {
  course: "learn.format.course",
  certification: "learn.format.certification",
  webinar: "learn.format.webinar",
  training: "learn.format.training",
}

const emptySubmission = {
  title: "",
  provider: "",
  description: "",
  format: "course",
  price: "",
  platform: "",
  url: "",
  countryOrigin: "",
  submittedByEmail: "",
}

export default function LearningPage() {
  const tr = useT()
  const [resources, setResources] = useState<LearningResource[]>([])
  const [loading, setLoading] = useState(true)
  // What went wrong, if anything: the list did not load, or a suggestion or rating did not save.
  const [failed, setFailed] = useState<"" | "load" | "save">("")
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedFormat, setSelectedFormat] = useState("all")

  const [submitOpen, setSubmitOpen] = useState(false)
  const [submission, setSubmission] = useState(emptySubmission)
  const [submitting, setSubmitting] = useState(false)
  const [submitDone, setSubmitDone] = useState(false)

  const [ratingItem, setRatingItem] = useState<LearningResource | null>(null)
  const [ratingValue, setRatingValue] = useState(0)
  const [ratingComment, setRatingComment] = useState("")
  const [ratingSubmitting, setRatingSubmitting] = useState(false)
  const [ratedIds, setRatedIds] = useState<Set<string>>(new Set())

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data, error } = await supabase
        .from("learning_resources")
        .select("*")
        .eq("is_published", true)
        .order("rating", { ascending: false })
      setResources(((data as Row[]) || []).map(mapRow))
      setLoading(false)
      if (error) setFailed("load")
    }
    load()
  }, [])

  async function handleSubmit() {
    if (!submission.title.trim()) return
    setSubmitting(true)
    const supabase = createClient()
    const { error } = await supabase.from("learning_resource_submissions").insert({
      title: submission.title.trim(),
      provider: submission.provider.trim() || null,
      description: submission.description.trim() || null,
      format: submission.format,
      price: submission.price.trim() || null,
      platform: submission.platform.trim() || null,
      url: submission.url.trim() || null,
      country_origin: submission.countryOrigin.trim() || null,
      submitted_by_email: submission.submittedByEmail.trim() || null,
    })
    setSubmitting(false)
    setFailed(error ? "save" : "")
    if (!error) {
      setSubmitDone(true)
      setSubmission(emptySubmission)
    }
  }

  async function handleSubmitRating() {
    if (!ratingItem || ratingValue < 1) return
    setRatingSubmitting(true)
    const supabase = createClient()
    const { error } = await supabase.from("learning_resource_reviews").insert({
      resource_id: ratingItem.id,
      rating: ratingValue,
      comment: ratingComment.trim() || null,
    })
    setRatingSubmitting(false)
    setFailed(error ? "save" : "")
    if (!error) {
      setRatedIds((prev) => new Set(prev).add(ratingItem.id))
      setRatingItem(null)
      setRatingValue(0)
      setRatingComment("")
    }
  }

  const filtered = resources.filter((r) => {
    const matchesSearch =
      r.title.toLowerCase().includes(searchTerm.toLowerCase()) || r.provider.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesFormat = selectedFormat === "all" || r.format === selectedFormat
    return matchesSearch && matchesFormat
  })

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main id="main-content">

      {/* Hero Section */}
      <section className="page-hero py-16 lg:py-20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto text-center">
            <Badge variant="secondary" className="mb-6">
              {tr("learn.badge")}
            </Badge>
            <h1 className="text-4xl sm:text-5xl font-bold text-balance mb-6">
              {tr("learn.heroTitle1")} <span className="text-primary">{tr("learn.heroTitle2")}</span>
            </h1>
            <p className="text-xl text-muted-foreground text-pretty mb-8 max-w-3xl mx-auto">
              {tr("learn.heroText")}
            </p>
          </div>
        </div>
      </section>

      {/* Evidence guide */}
      <section className="py-6 border-b">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-pretty">
            <span className="font-semibold">{tr("works.title")}</span> {tr("learn.guideText")}
          </p>
          <Button variant="outline" size="sm" asChild>
            <a href="/learning/what-works">{tr("learn.guideLink")}</a>
          </Button>
        </div>
      </section>

      {/* Search and Filter */}
      <section className="py-8 bg-background border-b">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row gap-4 items-center">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute start-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={tr("learn.searchPlaceholder")}
                className="ps-10"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <Select value={selectedFormat} onValueChange={setSelectedFormat}>
              <SelectTrigger className="w-[180px]" aria-label={tr("learn.formatLabel")}>
                <SelectValue placeholder={tr("learn.formatLabel")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{tr("learn.formats.all")}</SelectItem>
                <SelectItem value="course">{tr("learn.formats.course")}</SelectItem>
                <SelectItem value="certification">{tr("learn.formats.certification")}</SelectItem>
                <SelectItem value="webinar">{tr("learn.formats.webinar")}</SelectItem>
                <SelectItem value="training">{tr("learn.formats.training")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-12">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold mb-4">{tr("learn.resources")}</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              {filtered.length === 1 ? tr("learn.oneFound") : tr("dir.resultsFound", { n: filtered.length })}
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
            <p className="text-center text-muted-foreground">{tr("learn.loading")}</p>
          ) : filtered.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <GraduationCap className="h-10 w-10 mx-auto mb-4 opacity-50" />
              <p className="font-medium mb-1">{tr("learn.noneFound")}</p>
              <button className="text-sm underline" onClick={() => setSubmitOpen(true)}>
                {tr("learn.suggestOne")}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((r) => (
                <Card key={r.id} className="group transition-colors">
                  <CardHeader>
                    <div className="flex items-start justify-between mb-2">
                      <Badge variant="outline">{formatLabels[r.format] ? tr(formatLabels[r.format]) : r.format}</Badge>
                      {r.verified && (
                        <Badge variant="secondary" className="text-xs">
                          {tr("dir.verified")}
                        </Badge>
                      )}
                    </div>
                    <CardTitle className="text-lg group-hover:text-primary transition-colors">{r.title}</CardTitle>
                    <CardDescription>{r.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-1">
                          <Star className="h-4 w-4 fill-[var(--thread-gold)] text-[var(--thread-gold)]" />
                          <span className="font-medium">{r.rating}</span>
                          <span className="text-muted-foreground">({r.reviews})</span>
                        </div>
                        <Button
                          variant="link"
                          size="sm"
                          className="h-auto p-0 text-xs"
                          disabled={ratedIds.has(r.id)}
                          onClick={() => {
                            setRatingItem(r)
                            setRatingValue(0)
                            setRatingComment("")
                          }}
                        >
                          {ratedIds.has(r.id) ? tr("dir.thanksRating") : tr("dir.rate")}
                        </Button>
                      </div>

                      <div className="text-sm text-muted-foreground">
                        {r.provider && <div>{tr("learn.providerLine", { name: r.provider })}</div>}
                        {r.platform && <div>{tr("learn.platformLine", { name: r.platform })}</div>}
                        {r.countryOrigin && <div>{tr("learn.originLine", { name: r.countryOrigin })}</div>}
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t">
                        <div className="text-lg font-bold text-primary">{r.price || tr("learn.priceUnknown")}</div>
                        <Button size="sm" disabled={!r.url} asChild={Boolean(r.url)}>
                          {r.url ? (
                            <a href={r.url} target="_blank" rel="noopener noreferrer">
                              <ExternalLink className="h-4 w-4 me-2" aria-hidden="true" />
                              {tr("learn.view")}
                            </a>
                          ) : (
                            <span>{tr("learn.view")}</span>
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

      <DiscoveredList kind="story" />
      <DiscoveredList kind="video" />
      <DiscoveredList kind="book" />

      {/* CTA Section */}
      <section className="py-16 lg:py-20 bg-loom text-loom-foreground">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl lg:text-4xl font-bold text-balance mb-4">{tr("learn.ctaTitle")}</h2>
          <p className="text-xl opacity-90 text-pretty mb-8 max-w-2xl mx-auto">
            {tr("learn.ctaText")}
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
              {tr("learn.suggest")}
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
                  {tr("dir.thanksText")}
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button onClick={() => setSubmitOpen(false)}>{tr("dir.close")}</Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>{tr("learn.suggestTitle")}</DialogTitle>
                <DialogDescription>{tr("learn.suggestText")}</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="lr-title">{tr("learn.titleRequired")}</Label>
                  <Input
                    id="lr-title"
                    value={submission.title}
                    onChange={(e) => setSubmission({ ...submission, title: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="lr-format">{tr("learn.formatLabel")}</Label>
                    <Select value={submission.format} onValueChange={(value) => setSubmission({ ...submission, format: value })}>
                      <SelectTrigger id="lr-format">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="course">{tr("learn.format.course")}</SelectItem>
                        <SelectItem value="certification">{tr("learn.format.certification")}</SelectItem>
                        <SelectItem value="webinar">{tr("learn.format.webinar")}</SelectItem>
                        <SelectItem value="training">{tr("learn.format.training")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lr-provider">{tr("learn.provider")}</Label>
                    <Input
                      id="lr-provider"
                      value={submission.provider}
                      onChange={(e) => setSubmission({ ...submission, provider: e.target.value })}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lr-description">{tr("dir.description")}</Label>
                  <Textarea
                    id="lr-description"
                    value={submission.description}
                    onChange={(e) => setSubmission({ ...submission, description: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="lr-platform">{tr("learn.platform")}</Label>
                    <Input
                      id="lr-platform"
                      placeholder={tr("learn.platformPlaceholder")}
                      value={submission.platform}
                      onChange={(e) => setSubmission({ ...submission, platform: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lr-price">{tr("learn.price")}</Label>
                    <Input
                      id="lr-price"
                      placeholder={tr("learn.pricePlaceholder")}
                      value={submission.price}
                      onChange={(e) => setSubmission({ ...submission, price: e.target.value })}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lr-url">{tr("learn.url")}</Label>
                  <Input
                    id="lr-url"
                    value={submission.url}
                    onChange={(e) => setSubmission({ ...submission, url: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lr-country">{tr("learn.countryOrigin")}</Label>
                  <Input
                    id="lr-country"
                    value={submission.countryOrigin}
                    onChange={(e) => setSubmission({ ...submission, countryOrigin: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lr-email">{tr("learn.yourEmail")}</Label>
                  <Input
                    id="lr-email"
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

      {/* Rate dialog */}
      <Dialog open={Boolean(ratingItem)} onOpenChange={(open) => !open && setRatingItem(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{tr("dir.rateName", { name: ratingItem?.title ?? "" })}</DialogTitle>
            <DialogDescription>{tr("dir.shareExperience")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" onClick={() => setRatingValue(n)} aria-label={tr(n === 1 ? "dir.oneStar" : "dir.stars", { n })}>
                  <Star
                    className={`h-7 w-7 ${n <= ratingValue ? "fill-[var(--thread-gold)] text-[var(--thread-gold)]" : "text-muted-foreground"}`}
                  />
                </button>
              ))}
            </div>
            <div className="space-y-2">
              <Label htmlFor="lr-rating-comment">{tr("dir.comment")}</Label>
              <Textarea id="lr-rating-comment" value={ratingComment} onChange={(e) => setRatingComment(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRatingItem(null)}>
              {tr("dir.cancel")}
            </Button>
            {failed === "save" && (
              <p role="alert" className="w-full text-sm text-destructive">
                {t("state.saveFailed")}
              </p>
            )}
            <Button onClick={handleSubmitRating} disabled={ratingSubmitting || ratingValue < 1}>
              {ratingSubmitting ? tr("dir.submitting") : tr("dir.submitRating")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      </main>
    </div>
  )
}
