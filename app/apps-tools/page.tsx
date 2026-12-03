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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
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
import {
  Smartphone,
  Star,
  ExternalLink,
  Search,
  Heart,
  BookOpen,
  Eye,
  Calendar,
  MessageSquare,
  Wrench,
} from "lucide-react"

interface AppTool {
  id: string
  name: string
  developer: string
  description: string
  category: string
  type: "app" | "assistive_tech"
  platforms: string[]
  price: string
  url: string
  countryOrigin: string
  features: string[]
  rating: number
  reviews: number
  verified: boolean
}

interface AppToolRow {
  id: string
  name: string
  developer: string | null
  description: string | null
  category: string
  type: "app" | "assistive_tech"
  platforms: string[] | null
  price: string | null
  url: string | null
  country_origin: string | null
  features: string[] | null
  rating: number | null
  reviews: number | null
  verified: boolean | null
}

function mapRow(row: AppToolRow): AppTool {
  return {
    id: row.id,
    name: row.name,
    developer: row.developer || "",
    description: row.description || "",
    category: row.category,
    type: row.type,
    platforms: row.platforms || [],
    price: row.price || "",
    url: row.url || "",
    countryOrigin: row.country_origin || "",
    features: row.features || [],
    rating: row.rating || 0,
    reviews: row.reviews || 0,
    verified: row.verified || false,
  }
}

// Names and descriptions are in lib/i18n/messages/apps.ts (apps.cat.<key>.name / .desc).
const categoryMeta: Record<string, { icon: typeof Smartphone; color: string }> = {
  communication: {
    icon: MessageSquare,
    color: "bg-primary/10 text-primary",
  },
  learning: {
    icon: BookOpen,
    color: "bg-terracotta/10 text-terracotta",
  },
  sensory: {
    icon: Eye,
    color: "bg-terracotta/10 text-terracotta",
  },
  organization: {
    icon: Calendar,
    color: "bg-primary/10 text-primary",
  },
  social: {
    icon: Heart,
    color: "bg-secondary text-secondary-foreground",
  },
  wellness: {
    icon: Smartphone,
    color: "bg-secondary text-secondary-foreground",
  },
}

const emptySubmission = {
  name: "",
  developer: "",
  description: "",
  category: "learning",
  type: "app",
  platforms: "",
  price: "",
  url: "",
  countryOrigin: "",
  submittedByEmail: "",
}

export default function AppsToolsPage() {
  const tr = useT()
  const catName = (key: string) => (categoryMeta[key] ? tr(`apps.cat.${key}.name` as MessageKey) : key)
  const [titleBefore, titleAfter] = tr("apps.title").split("{nd}")
  const [noAppsBefore, noAppsAfter] = tr("apps.noApps").split("{link}")
  const [noTechBefore, noTechAfter] = tr("apps.noTech").split("{link}")
  const [items, setItems] = useState<AppTool[]>([])
  const [loading, setLoading] = useState(true)
  // What went wrong, if anything: the list did not load, or a suggestion or rating did not save.
  const [failed, setFailed] = useState<"" | "load" | "save">("")
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("all")
  const [selectedPlatform, setSelectedPlatform] = useState("all")
  const [activeTab, setActiveTab] = useState("apps")

  const [submitOpen, setSubmitOpen] = useState(false)
  const [submission, setSubmission] = useState(emptySubmission)
  const [submitting, setSubmitting] = useState(false)
  const [submitDone, setSubmitDone] = useState(false)

  const [ratingItem, setRatingItem] = useState<AppTool | null>(null)
  const [ratingValue, setRatingValue] = useState(0)
  const [ratingComment, setRatingComment] = useState("")
  const [ratingSubmitting, setRatingSubmitting] = useState(false)
  const [ratedIds, setRatedIds] = useState<Set<string>>(new Set())

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data, error } = await supabase
        .from("apps_tools")
        .select("*")
        .eq("is_published", true)
        .order("rating", { ascending: false })

      setItems(((data as AppToolRow[]) || []).map(mapRow))
      setLoading(false)
      if (error) setFailed("load")
    }
    load()
  }, [])

  async function handleSubmit() {
    if (!submission.name.trim()) return
    setSubmitting(true)
    const supabase = createClient()
    const { error } = await supabase.from("apps_tools_submissions").insert({
      name: submission.name.trim(),
      developer: submission.developer.trim() || null,
      description: submission.description.trim() || null,
      category: submission.category,
      type: submission.type,
      platforms: submission.platforms
        .split(",")
        .map((p) => p.trim())
        .filter(Boolean),
      price: submission.price.trim() || null,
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
    const { error } = await supabase.from("apps_tools_reviews").insert({
      app_id: ratingItem.id,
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

  const apps = items.filter((i) => i.type === "app")
  const assistiveTech = items.filter((i) => i.type === "assistive_tech")

  const activeList = activeTab === "apps" ? apps : assistiveTech

  const filtered = activeList.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.features.some((f) => f.toLowerCase().includes(searchTerm.toLowerCase()))
    const matchesCategory = selectedCategory === "all" || item.category === selectedCategory
    const matchesPlatform =
      selectedPlatform === "all" || item.platforms.some((p) => p.toLowerCase() === selectedPlatform)
    return matchesSearch && matchesCategory && matchesPlatform
  })

  const categoryCounts = Object.keys(categoryMeta).reduce<Record<string, number>>((acc, key) => {
    acc[key] = apps.filter((a) => a.category === key).length
    return acc
  }, {})

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main id="main-content">

      {/* Hero Section */}
      <section className="page-hero py-16 lg:py-20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto text-center">
            <Badge variant="secondary" className="mb-6">
              {tr("apps.badge")}
            </Badge>
            <h1 className="text-4xl sm:text-5xl font-bold text-balance mb-6">
              {titleBefore}<span className="text-primary">{tr("apps.titleHighlight")}</span>{titleAfter}
            </h1>
            <p className="text-xl text-muted-foreground text-pretty mb-8 max-w-3xl mx-auto">
              {tr("apps.intro")}
            </p>
          </div>
        </div>
      </section>

      {/* Search and Filter */}
      <section className="py-8 bg-background border-b">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row gap-4 items-center">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute start-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={tr("apps.searchPlaceholder")}
                className="ps-10"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="w-[160px]" aria-label={tr("apps.category")}>
                  <SelectValue placeholder={tr("apps.category")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{tr("apps.allCategories")}</SelectItem>
                  {Object.keys(categoryMeta).map((key) => (
                    <SelectItem key={key} value={key}>
                      {catName(key)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={selectedPlatform} onValueChange={setSelectedPlatform}>
                <SelectTrigger className="w-[120px]" aria-label={tr("apps.platform")}>
                  <SelectValue placeholder={tr("apps.platform")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{tr("apps.allPlatforms")}</SelectItem>
                  <SelectItem value="ios">iOS</SelectItem>
                  <SelectItem value="android">Android</SelectItem>
                  <SelectItem value="web">Web</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Overview */}
      <section className="py-12 bg-muted/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">{tr("apps.exploreTitle")}</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              {tr("apps.exploreText")}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Object.entries(categoryMeta).map(([key, meta]) => (
              <Card key={key} className="group transition-colors">
                <CardHeader>
                  <div className={`w-12 h-12 rounded-lg flex items-center justify-center mb-4 ${meta.color}`}>
                    <meta.icon className="h-6 w-6" />
                  </div>
                  <CardTitle className="group-hover:text-primary transition-colors">{catName(key)}</CardTitle>
                  <CardDescription>{tr(`apps.cat.${key}.desc` as MessageKey)}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <Badge variant="secondary">{tr("apps.count", { n: categoryCounts[key] || 0 })}</Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="group-hover:bg-primary group-hover:text-primary-foreground"
                      onClick={() => {
                        setActiveTab("apps")
                        setSelectedCategory(key)
                      }}
                    >
                      {tr("apps.explore")}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-12">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2 max-w-md mx-auto mb-8">
              <TabsTrigger value="apps">{tr("apps.tabApps")}</TabsTrigger>
              <TabsTrigger value="assistive_tech">{tr("apps.tabTech")}</TabsTrigger>
            </TabsList>

            <TabsContent value="apps" className="space-y-8">
              <div className="text-center mb-8">
                <h2 className="text-3xl font-bold mb-4">{tr("apps.appsTitle")}</h2>
                <p className="text-muted-foreground max-w-2xl mx-auto">
                  {tr("apps.appsText")}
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
                <p className="text-center text-muted-foreground">{tr("apps.loading")}</p>
              ) : filtered.length === 0 ? (
                <Card>
                  <CardContent className="p-12 text-center text-muted-foreground">
                    {noAppsBefore}
                    <button className="underline" onClick={() => setSubmitOpen(true)}>
                      {tr("apps.submitOne")}
                    </button>
                    {noAppsAfter}
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filtered.map((app) => (
                    <Card key={app.id} className="group transition-colors">
                      <CardHeader>
                        <div className="flex items-start gap-3 mb-3">
                          <div className="w-16 h-16 bg-muted rounded-lg flex items-center justify-center flex-shrink-0">
                            <Smartphone className="h-8 w-8 text-muted-foreground" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <CardTitle className="text-lg group-hover:text-primary transition-colors truncate">
                                {app.name}
                              </CardTitle>
                            </div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <Badge variant="outline" className="text-xs">
                                {catName(app.category)}
                              </Badge>
                              {app.verified && (
                                <Badge variant="secondary" className="text-xs">
                                  {tr("dir.verified")}
                                </Badge>
                              )}
                              {app.countryOrigin && (
                                <Badge variant="outline" className="text-xs">
                                  {app.countryOrigin}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                        <CardDescription className="text-sm">{app.description}</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          <div className="flex items-center justify-between text-sm">
                            <div className="flex items-center gap-1">
                              <Star className="h-4 w-4 fill-[var(--thread-gold)] text-[var(--thread-gold)]" />
                              <span className="font-medium">{app.rating}</span>
                              <span className="text-muted-foreground">({app.reviews})</span>
                            </div>
                            <Button
                              variant="link"
                              size="sm"
                              className="h-auto p-0 text-xs"
                              disabled={ratedIds.has(app.id)}
                              onClick={() => {
                                setRatingItem(app)
                                setRatingValue(0)
                                setRatingComment("")
                              }}
                            >
                              {ratedIds.has(app.id) ? tr("dir.thanksRating") : tr("dir.rate")}
                            </Button>
                          </div>

                          <div className="flex flex-wrap gap-1">
                            {app.platforms.map((platform) => (
                              <Badge key={platform} variant="secondary" className="text-xs">
                                {platform}
                              </Badge>
                            ))}
                          </div>

                          {app.developer && <div className="text-sm text-muted-foreground">{tr("apps.developer", { name: app.developer })}</div>}

                          {app.features.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {app.features.slice(0, 3).map((feature) => (
                                <Badge key={feature} variant="outline" className="text-xs">
                                  {feature}
                                </Badge>
                              ))}
                            </div>
                          )}

                          <div className="flex items-center justify-between pt-2 border-t">
                            <div className="text-lg font-bold text-primary">{app.price || tr("apps.priceUnknown")}</div>
                            <Button size="sm" disabled={!app.url} asChild={Boolean(app.url)}>
                              {app.url ? (
                                <a href={app.url} target="_blank" rel="noopener noreferrer">
                                  <ExternalLink className="h-4 w-4 me-2" aria-hidden="true" />
                                  {tr("apps.view")}
                                </a>
                              ) : (
                                <span>{tr("apps.view")}</span>
                              )}
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="assistive_tech" className="space-y-8">
              <div className="text-center mb-8">
                <h2 className="text-3xl font-bold mb-4">{tr("apps.techTitle")}</h2>
                <p className="text-muted-foreground max-w-2xl mx-auto">
                  {tr("apps.techText")}
                </p>
              </div>

              {loading ? (
                <p className="text-center text-muted-foreground">{tr("apps.loading")}</p>
              ) : filtered.length === 0 ? (
                <Card>
                  <CardContent className="p-12 text-center text-muted-foreground">
                    {noTechBefore}
                    <button className="underline" onClick={() => setSubmitOpen(true)}>
                      {tr("apps.submitOne")}
                    </button>
                    {noTechAfter}
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {filtered.map((tech) => (
                    <Card key={tech.id} className="group transition-colors">
                      <CardHeader>
                        <div className="flex items-start justify-between mb-2">
                          <Badge variant="outline">{catName(tech.category)}</Badge>
                          <div className="flex items-center gap-1">
                            <Star className="h-4 w-4 fill-[var(--thread-gold)] text-[var(--thread-gold)]" />
                            <span className="text-sm font-medium">{tech.rating}</span>
                            <span className="text-xs text-muted-foreground">({tech.reviews})</span>
                          </div>
                        </div>
                        <CardTitle className="text-xl group-hover:text-primary transition-colors">
                          {tech.name}
                        </CardTitle>
                        <CardDescription>{tech.description}</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          <div className="text-2xl font-bold text-primary">{tech.price || tr("apps.priceUnknown")}</div>

                          {tech.features.length > 0 && (
                            <div>
                              <h4 className="font-medium mb-2">{tr("apps.keyFeatures")}</h4>
                              <div className="flex flex-wrap gap-1">
                                {tech.features.map((feature) => (
                                  <Badge key={feature} variant="secondary" className="text-xs">
                                    {feature}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          )}

                          <div className="flex gap-2">
                            <Button
                              className="flex-1 group-hover:bg-primary group-hover:text-primary-foreground"
                              disabled={!tech.url}
                              asChild={Boolean(tech.url)}
                            >
                              {tech.url ? (
                                <a href={tech.url} target="_blank" rel="noopener noreferrer">
                                  {tr("apps.findSuppliers")}
                                </a>
                              ) : (
                                <span>{tr("apps.findSuppliers")}</span>
                              )}
                            </Button>
                            <Button
                              variant="outline"
                              disabled={ratedIds.has(tech.id)}
                              onClick={() => {
                                setRatingItem(tech)
                                setRatingValue(0)
                                setRatingComment("")
                              }}
                            >
                              {ratedIds.has(tech.id) ? tr("apps.rated") : tr("dir.rate")}
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </section>

      {/* Accessibility Features */}
      <section className="py-20 bg-muted/30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">{tr("apps.a11yTitle")}</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              {tr("apps.a11yText")}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-3">
                <Eye className="h-6 w-6 text-primary" />
              </div>
              <h3 className="font-semibold mb-2">{tr("apps.visual")}</h3>
              <p className="text-sm text-muted-foreground">{tr("apps.visualText")}</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-terracotta/10 rounded-lg flex items-center justify-center mx-auto mb-3">
                <MessageSquare className="h-6 w-6 text-terracotta" />
              </div>
              <h3 className="font-semibold mb-2">{tr("apps.audio")}</h3>
              <p className="text-sm text-muted-foreground">{tr("apps.audioText")}</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-terracotta/10 rounded-lg flex items-center justify-center mx-auto mb-3">
                <Wrench className="h-6 w-6 text-terracotta" />
              </div>
              <h3 className="font-semibold mb-2">{tr("apps.motor")}</h3>
              <p className="text-sm text-muted-foreground">{tr("apps.motorText")}</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-3">
                <BookOpen className="h-6 w-6 text-primary" />
              </div>
              <h3 className="font-semibold mb-2">{tr("apps.cognitive")}</h3>
              <p className="text-sm text-muted-foreground">
                {tr("apps.cognitiveText")}
              </p>
            </div>
          </div>
        </div>
      </section>

      <DiscoveredList kind="app" />

      {/* CTA Section */}
      <section className="py-16 lg:py-20 bg-loom text-loom-foreground">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl lg:text-4xl font-bold text-balance mb-4">
            {tr("apps.cantFind")}
          </h2>
          <p className="text-xl opacity-90 text-pretty mb-8 max-w-2xl mx-auto">
            {tr("apps.cantFindText")}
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
              {tr("apps.suggest")}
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
                <DialogTitle>{tr("apps.suggest")}</DialogTitle>
                <DialogDescription>
                  {tr("apps.suggestText")}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="app-name">{tr("dir.nameRequired")}</Label>
                  <Input
                    id="app-name"
                    value={submission.name}
                    onChange={(e) => setSubmission({ ...submission, name: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="app-type">{tr("dir.type")}</Label>
                    <Select value={submission.type} onValueChange={(value) => setSubmission({ ...submission, type: value })}>
                      <SelectTrigger id="app-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="app">{tr("apps.typeApp")}</SelectItem>
                        <SelectItem value="assistive_tech">{tr("apps.tabTech")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="app-category">{tr("apps.category")}</Label>
                    <Select
                      value={submission.category}
                      onValueChange={(value) => setSubmission({ ...submission, category: value })}
                    >
                      <SelectTrigger id="app-category">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.keys(categoryMeta).map((key) => (
                          <SelectItem key={key} value={key}>
                            {catName(key)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="app-developer">{tr("apps.developerLabel")}</Label>
                  <Input
                    id="app-developer"
                    value={submission.developer}
                    onChange={(e) => setSubmission({ ...submission, developer: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="app-description">{tr("dir.description")}</Label>
                  <Textarea
                    id="app-description"
                    value={submission.description}
                    onChange={(e) => setSubmission({ ...submission, description: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="app-platforms">{tr("apps.platformsLabel")}</Label>
                    <Input
                      id="app-platforms"
                      placeholder="iOS, Android, Web"
                      value={submission.platforms}
                      onChange={(e) => setSubmission({ ...submission, platforms: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="app-price">{tr("apps.price")}</Label>
                    <Input
                      id="app-price"
                      placeholder={tr("apps.pricePlaceholder")}
                      value={submission.price}
                      onChange={(e) => setSubmission({ ...submission, price: e.target.value })}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="app-url">{tr("apps.url")}</Label>
                  <Input
                    id="app-url"
                    value={submission.url}
                    onChange={(e) => setSubmission({ ...submission, url: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="app-country">{tr("apps.countryOrigin")}</Label>
                  <Input
                    id="app-country"
                    value={submission.countryOrigin}
                    onChange={(e) => setSubmission({ ...submission, countryOrigin: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="app-your-email">{tr("dir.yourEmail")}</Label>
                  <Input
                    id="app-your-email"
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
                <Button onClick={handleSubmit} disabled={submitting || !submission.name.trim()}>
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
            <DialogTitle>{tr("dir.rateName", { name: ratingItem?.name ?? "" })}</DialogTitle>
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
              <Label htmlFor="app-rating-comment">{tr("dir.comment")}</Label>
              <Textarea id="app-rating-comment" value={ratingComment} onChange={(e) => setRatingComment(e.target.value)} />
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
