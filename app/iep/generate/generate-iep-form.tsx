"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Navigation } from "@/components/navigation"
import { UpgradePrompt } from "@/components/upgrade-prompt"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Icons } from "@/lib/icons"
import { IEPService } from "@/lib/iep-service"
import { createClient } from "@/lib/supabase/client"
import { isFederationEnabled } from "@/lib/federation/config"
import { mapRemoteAssessmentResult, goalDomainForDiagnosisDomain } from "@/lib/federation/map-assessment-domains"
import { GOAL_DOMAINS } from "@/lib/constants/iep"
import type { DiagnosisDomain, GeneratedGoal, GoalDomain, LearnerProfile, SubscriptionTier } from "@/lib/types/iep"
import { calmMessage } from "@/lib/calm"
import { useT } from "@/components/language-provider"

type LearnerDraft = Pick<LearnerProfile, "name" | "age" | "gender" | "country" | "diagnosis_domains">
type WizardGoal = GeneratedGoal & { fromSuggestion: boolean }
type Step = "person" | "areas" | "goals" | "review"

const STEPS: { id: Step }[] = [{ id: "person" }, { id: "areas" }, { id: "goals" }, { id: "review" }]

const DIAGNOSIS_OPTIONS: { id: DiagnosisDomain }[] = [
  { id: "ASD" },
  { id: "ADHD" },
  { id: "Dyslexia" },
  { id: "Dyspraxia" },
  { id: "Sensory" },
  { id: "Cognitive" },
]

const MEASUREMENTS = [
  "Check-in rating (1-5) each week",
  "Count how often it happens each week",
  "Observation notes from home or school",
  "Samples of work",
]
// The sentences above are saved with the goal; these are their display labels.
const MEASUREMENT_KEYS = ["iepapp.g.measure.0", "iepapp.g.measure.1", "iepapp.g.measure.2", "iepapp.g.measure.3"] as const

const field = "w-full px-3 py-2 border rounded-lg bg-background"

const emptyGoal = (domain: GoalDomain = "communication"): WizardGoal => ({
  domain,
  goal_description: "",
  target_metric: "",
  timeline: "3 months",
  baseline: "",
  measurement: MEASUREMENTS[0],
  target_date: "",
  fromSuggestion: false,
})

interface Props {
  learners: LearnerProfile[]
  initialLearnerId?: string
  canAddLearner: boolean
  learnerLimit: number
  upgradeTier: SubscriptionTier
}

export function GenerateIEPForm({ learners, initialLearnerId, canAddLearner, learnerLimit, upgradeTier }: Props) {
  const tr = useT()
  const measureLabel = (m?: string) => {
    const key = MEASUREMENT_KEYS[MEASUREMENTS.indexOf(m ?? "")]
    return key ? tr(key) : (m ?? "")
  }
  const [step, setStep] = useState<Step>("person")
  const [learnerId, setLearnerId] = useState<string | "new">(
    initialLearnerId ?? (learners.length > 0 ? learners[0].id : "new"),
  )
  const [profile, setProfile] = useState<Partial<LearnerDraft>>({ name: "", age: 0, gender: "", country: "", diagnosis_domains: [] })
  const [goals, setGoals] = useState<WizardGoal[]>([])
  const [draft, setDraft] = useState<WizardGoal | null>(null)
  const [draftStep, setDraftStep] = useState(0)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  // Support areas chosen in this session for an existing person (only used
  // to shape suggestions; their saved profile isn't changed).
  const [existingAreas, setExistingAreas] = useState<Record<string, DiagnosisDomain[]>>({})

  const existing = learners.find((l) => l.id === learnerId)
  const person: Partial<LearnerDraft> = existing ?? profile
  const areas =
    (learnerId === "new" ? profile.diagnosis_domains : (existingAreas[learnerId] ?? existing?.diagnosis_domains)) ?? []
  function setAreas(next: DiagnosisDomain[]) {
    if (learnerId === "new") setProfile((p) => ({ ...p, diagnosis_domains: next }))
    else setExistingAreas((prev) => ({ ...prev, [learnerId]: next }))
  }

  // Optional NeuRafiki import (Phase 1 federation, see lib/federation/).
  const [canImport, setCanImport] = useState(false)
  const [importing, setImporting] = useState(false)
  const [importMessage, setImportMessage] = useState<{ ok: boolean; text: string } | null>(null)

  useEffect(() => {
    if (!isFederationEnabled()) return
    ;(async () => {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) return
      const { data } = await supabase
        .from("linked_accounts")
        .select("id, scopes")
        .eq("local_user_id", user.id)
        .eq("remote_app", "neurafiki")
        .eq("status", "active")
      setCanImport((data || []).some((row) => (row.scopes as string[])?.includes("assessment_sync")))
    })().catch(() => setCanImport(false))
  }, [])

  async function importFromNeuRafiki() {
    setImporting(true)
    setImportMessage(null)
    try {
      const res = await fetch("/api/federation/import-assessment", { method: "POST" })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || tr("iepapp.g.importFailed"))
      const mapped = mapRemoteAssessmentResult(data)
      if (mapped.length === 0) throw new Error(tr("iepapp.g.importNone"))

      setAreas(Array.from(new Set([...areas, ...mapped.map((m) => m.domain)])))
      setGoals((prev) => [
        ...prev,
        ...mapped.map(({ domain, profileName, source }) => ({
          ...emptyGoal(goalDomainForDiagnosisDomain(domain)),
          goal_description: `Address ${domain} needs identified by the NeuRafiki assessment`,
          baseline:
            source.percentage_score != null
              ? `Assessment score ${source.percentage_score.toFixed(1)}%${source.risk_level ? ` (risk level: ${source.risk_level})` : ""}`
              : "See NeuRafiki assessment",
          target_metric: "Improvement on the next assessment and in weekly check-ins",
          notes: source.recommendations
            ? `Imported from NeuRafiki assessment (${profileName}). ${source.recommendations}`
            : `Imported from NeuRafiki assessment (${profileName}).`,
        })),
      ])
      setImportMessage({ ok: true, text: tr(mapped.length === 1 ? "iepapp.g.importedOne" : "iepapp.g.importedOther", { n: mapped.length }) })
    } catch (err) {
      setImportMessage({ ok: false, text: calmMessage(err, tr("state.saveFailed")) })
    } finally {
      setImporting(false)
    }
  }

  const personReady = learnerId !== "new" || Boolean(profile.name && profile.age && profile.country)
  const suggestions = draft ? IEPService.suggestionsFor(areas, draft.domain) : []

  // The goal builder's own steps: area -> goal -> baseline -> target & measurement.
  const draftSteps = [tr("iepapp.g.draft.area"), tr("iepapp.g.draft.goal"), tr("iepapp.g.draft.baseline"), tr("iepapp.g.draft.target")]
  const draftStepReady = !draft
    ? false
    : [true, Boolean(draft.goal_description.trim()), Boolean(draft.baseline?.trim()), Boolean(draft.target_metric.trim() && draft.measurement)][
        draftStep
      ]

  async function createPlan() {
    setIsSubmitting(true)
    setSubmitError(null)
    try {
      let id = learnerId
      if (id === "new") {
        const res = await fetch("/api/iep/learner", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...profile, diagnosis_domains: profile.diagnosis_domains || [] }),
        })
        const learner = await res.json()
        if (!res.ok) throw new Error(learner.error || tr("iepapp.g.createLearnerFailed"))
        id = learner.id
      }

      const strip = ({ fromSuggestion: _ignored, ...g }: WizardGoal): GeneratedGoal => g
      const name = person.name || "learner"
      const res = await fetch("/api/iep/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          learner_id: id,
          title: `IEP for ${name}`,
          description: `Individualized Education Plan for ${name}, created ${new Date().toLocaleDateString()}`,
          adaptive_goals: goals.filter((g) => g.fromSuggestion).map(strip),
          custom_goals: goals.filter((g) => !g.fromSuggestion).map(strip),
          ai_summary: IEPService.generateIEPSummary({ name, age: person.age ?? null }, goals),
        }),
      })
      const iep = await res.json()
      if (!res.ok) throw new Error(iep.error || tr("iepapp.g.createPlanFailed"))

      window.location.href = `/journey/${id}`
    } catch (err) {
      setSubmitError(calmMessage(err, tr("state.saveFailed")))
      setIsSubmitting(false)
    }
  }

  const stepIndex = STEPS.findIndex((s) => s.id === step)

  return (
    <div className="min-h-screen bg-background">
      <Navigation />

      <main id="main-content" className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="max-w-3xl mx-auto">
          <div className="mb-10">
            <Link href="/dashboard" className="inline-flex items-center gap-2 text-primary hover:underline mb-4">
              <Icons.ArrowLeft className="rtl:rotate-180 h-4 w-4" />
              {tr("iepapp.g.dashboard")}
            </Link>
            <h1 className="text-4xl font-bold text-balance mb-2">{tr("iepapp.g.title")}</h1>
            <p className="text-lg text-muted-foreground">{tr("iepapp.g.intro")}</p>
          </div>

          <ol aria-label={tr("iepapp.g.stepsAria")} className="flex gap-2 mb-10 overflow-x-auto pb-2">
            {STEPS.map((s, i) => (
              <li key={s.id} aria-current={step === s.id ? "step" : undefined} className="flex items-center gap-2 shrink-0">
                <span
                  aria-hidden="true"
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
                    i === stepIndex ? "bg-primary text-primary-foreground" : i < stepIndex ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"
                  }`}
                >
                  {i + 1}
                </span>
                <span className="text-sm font-medium">{tr(`iepapp.g.step.${s.id}`)}</span>
              </li>
            ))}
          </ol>

          {step === "person" && (
            <Card>
              <CardHeader>
                <CardTitle>{tr("iepapp.g.whoFor")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <fieldset className="space-y-2">
                  <legend className="sr-only">{tr("iepapp.g.step.person")}</legend>
                  {learners.map((l) => (
                    <label key={l.id} className="flex items-center gap-3 rounded-lg border p-3 cursor-pointer">
                      <input type="radio" name="learner" checked={learnerId === l.id} onChange={() => setLearnerId(l.id)} />
                      <span className="font-medium">{l.name}</span>
                    </label>
                  ))}
                  <label className="flex items-center gap-3 rounded-lg border p-3 cursor-pointer">
                    <input
                      type="radio"
                      name="learner"
                      checked={learnerId === "new"}
                      disabled={!canAddLearner}
                      onChange={() => setLearnerId("new")}
                    />
                    <span className="font-medium">{tr("iepapp.g.someoneNew")}</span>
                  </label>
                </fieldset>

                {!canAddLearner && (
                  <UpgradePrompt
                    message={tr(learnerLimit === 1 ? "iepapp.g.limitOne" : "iepapp.g.limitOther", { n: learnerLimit })}
                    requiredTier={upgradeTier}
                  />
                )}

                {learnerId === "new" && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <label className="text-sm font-medium space-y-2">
                      <span>{tr("iepapp.g.name")}</span>
                      <input className={field} value={profile.name || ""} onChange={(e) => setProfile({ ...profile, name: e.target.value })} required />
                    </label>
                    <label className="text-sm font-medium space-y-2">
                      <span>{tr("iepapp.g.age")}</span>
                      <input
                        className={field}
                        type="number"
                        min={0}
                        value={profile.age || ""}
                        onChange={(e) => setProfile({ ...profile, age: Number.parseInt(e.target.value) || 0 })}
                        required
                      />
                    </label>
                    <label className="text-sm font-medium space-y-2">
                      <span>{tr("iepapp.g.gender")}</span>
                      <select className={field} value={profile.gender || ""} onChange={(e) => setProfile({ ...profile, gender: e.target.value })}>
                        <option value="">{tr("iepapp.g.gender.none")}</option>
                        <option value="Male">{tr("iepapp.g.gender.male")}</option>
                        <option value="Female">{tr("iepapp.g.gender.female")}</option>
                        <option value="Non-binary">{tr("iepapp.g.gender.nonBinary")}</option>
                      </select>
                    </label>
                    <label className="text-sm font-medium space-y-2">
                      <span>{tr("iepapp.g.country")}</span>
                      <input className={field} value={profile.country || ""} onChange={(e) => setProfile({ ...profile, country: e.target.value })} required />
                    </label>
                  </div>
                )}

                <Button onClick={() => setStep("areas")} disabled={!personReady}>
                  {tr("iepapp.g.nextAreas")}
                </Button>
              </CardContent>
            </Card>
          )}

          {step === "areas" && (
            <div className="space-y-6">
              {canImport && (
                <Card className="border-dashed">
                  <CardHeader>
                    <CardTitle>{tr("iepapp.g.importTitle")}</CardTitle>
                    <CardDescription>{tr("iepapp.g.importDesc")}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {importMessage && (
                      <p role={importMessage.ok ? "status" : "alert"} className={`text-sm ${importMessage.ok ? "text-primary" : "text-destructive"}`}>
                        {importMessage.text}
                      </p>
                    )}
                    <Button variant="outline" onClick={importFromNeuRafiki} disabled={importing}>
                      {importing ? tr("iepapp.g.importing") : tr("iepapp.g.importButton")}
                    </Button>
                  </CardContent>
                </Card>
              )}

              <Card>
                <CardHeader>
                  <CardTitle>{tr("iepapp.g.areasTitle")}</CardTitle>
                  <CardDescription>{tr("iepapp.g.areasDesc")}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {DIAGNOSIS_OPTIONS.map(({ id }) => {
                      const selected = areas.includes(id)
                      return (
                        <button
                          key={id}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => setAreas(selected ? areas.filter((a) => a !== id) : [...areas, id])}
                          className={`text-start p-4 border-2 rounded-lg transition-colors ${selected ? "border-primary bg-primary/5" : "border-muted hover:border-primary/50"}`}
                        >
                          <span className="font-semibold block">{id}</span>
                          <span className="text-sm text-muted-foreground">{tr(`iepapp.g.hint.${id}`)}</span>
                        </button>
                      )
                    })}
                  </div>
                  <div className="flex gap-3">
                    <Button variant="outline" onClick={() => setStep("person")}>
                      {tr("iepapp.g.back")}
                    </Button>
                    <Button onClick={() => setStep("goals")}>{tr("iepapp.g.nextGoals")}</Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {step === "goals" && (
            <div className="space-y-6">
              {goals.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>{tr("iepapp.g.goalsSoFar")}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {goals.map((g, i) => (
                      <div key={i} className="rounded-lg border p-4 text-sm space-y-1">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <Badge variant="secondary" className="capitalize mb-1">
                              {tr(`iepapp.domain.${g.domain}`)}
                            </Badge>
                            <p className="font-semibold">{g.goal_description}</p>
                          </div>
                          <Button size="sm" variant="ghost" onClick={() => setGoals(goals.filter((_, j) => j !== i))}>
                            {tr("iepapp.g.remove")}
                          </Button>
                        </div>
                        <p>
                          <span className="text-muted-foreground">{tr("iepapp.g.now")}</span> {g.baseline || tr("iepapp.g.notSet")}
                        </p>
                        <p>
                          <span className="text-muted-foreground">{tr("iepapp.g.target")}</span> {g.target_metric || tr("iepapp.g.notSet")}
                        </p>
                        <p>
                          <span className="text-muted-foreground">{tr("iepapp.g.measuredBy")}</span> {measureLabel(g.measurement)}
                          {g.target_date ? ` · ${tr("iepapp.g.byDate", { date: g.target_date })}` : ""}
                        </p>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}

              {draft ? (
                <Card>
                  <CardHeader>
                    <CardDescription>
                      {tr("iepapp.g.newGoalStep", { n: draftStep + 1, total: draftSteps.length })}
                    </CardDescription>
                    <CardTitle>{draftSteps[draftStep]}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {draftStep === 0 && (
                      <label className="block text-sm font-medium space-y-2">
                        <span>{tr("iepapp.g.whichArea")}</span>
                        <select
                          className={field}
                          value={draft.domain}
                          onChange={(e) => setDraft({ ...draft, domain: e.target.value as GoalDomain, goal_description: "", target_metric: "", fromSuggestion: false })}
                        >
                          {GOAL_DOMAINS.map((d) => (
                            <option key={d} value={d} className="capitalize">
                              {tr(`iepapp.domain.${d}`)}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}

                    {draftStep === 1 && (
                      <div className="space-y-4">
                        {suggestions.length > 0 && (
                          <fieldset className="space-y-2">
                            <legend className="text-sm font-medium mb-1">{tr("iepapp.g.suggestions")}</legend>
                            {suggestions.map((s) => (
                              <label key={s.suggestion} className="flex items-start gap-3 rounded-lg border p-3 cursor-pointer text-sm">
                                <input
                                  type="radio"
                                  name="suggestion"
                                  className="mt-1"
                                  checked={draft.goal_description === s.suggestion}
                                  onChange={() =>
                                    setDraft({ ...draft, goal_description: s.suggestion, target_metric: draft.target_metric || s.metric, fromSuggestion: true })
                                  }
                                />
                                <span lang="en">{s.suggestion}</span>
                              </label>
                            ))}
                          </fieldset>
                        )}
                        <label className="block text-sm font-medium space-y-2">
                          <span>{suggestions.length > 0 ? tr("iepapp.g.orWriteOwn") : tr("iepapp.g.describeGoal")}</span>
                          <textarea
                            className={field}
                            rows={2}
                            value={draft.goal_description}
                            onChange={(e) => setDraft({ ...draft, goal_description: e.target.value, fromSuggestion: false })}
                            placeholder={tr("iepapp.g.goalPlaceholder")}
                          />
                        </label>
                      </div>
                    )}

                    {draftStep === 2 && (
                      <label className="block text-sm font-medium space-y-2">
                        <span>{tr("iepapp.g.baselineLabel")}</span>
                        <textarea
                          className={field}
                          rows={3}
                          value={draft.baseline}
                          onChange={(e) => setDraft({ ...draft, baseline: e.target.value })}
                          placeholder={tr("iepapp.g.baselinePlaceholder")}
                        />
                      </label>
                    )}

                    {draftStep === 3 && (
                      <div className="space-y-4">
                        <label className="block text-sm font-medium space-y-2">
                          <span>{tr("iepapp.g.successLabel")}</span>
                          <textarea
                            className={field}
                            rows={2}
                            value={draft.target_metric}
                            onChange={(e) => setDraft({ ...draft, target_metric: e.target.value })}
                            placeholder={tr("iepapp.g.successPlaceholder")}
                          />
                        </label>
                        <label className="block text-sm font-medium space-y-2">
                          <span>{tr("iepapp.g.measureLabel")}</span>
                          <select className={field} value={draft.measurement} onChange={(e) => setDraft({ ...draft, measurement: e.target.value })}>
                            {MEASUREMENTS.map((m) => (
                              <option key={m} value={m}>{measureLabel(m)}</option>
                            ))}
                          </select>
                        </label>
                        <label className="block text-sm font-medium space-y-2">
                          <span>{tr("iepapp.g.reviewBy")}</span>
                          <input type="date" className={field} value={draft.target_date} onChange={(e) => setDraft({ ...draft, target_date: e.target.value })} />
                        </label>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-3 pt-2">
                      <Button variant="outline" onClick={() => (draftStep === 0 ? setDraft(null) : setDraftStep(draftStep - 1))}>
                        {draftStep === 0 ? tr("iepapp.g.cancel") : tr("iepapp.g.back")}
                      </Button>
                      {draftStep < draftSteps.length - 1 ? (
                        <Button onClick={() => setDraftStep(draftStep + 1)} disabled={!draftStepReady}>
                          {tr("iepapp.g.next")}
                        </Button>
                      ) : (
                        <Button
                          disabled={!draftStepReady}
                          onClick={() => {
                            setGoals([...goals, { ...draft, goal_description: draft.goal_description.trim() }])
                            setDraft(null)
                          }}
                        >
                          {tr("iepapp.g.addGoal")}
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Button
                  variant="outline"
                  className="w-full border-dashed"
                  onClick={() => {
                    setDraft(emptyGoal())
                    setDraftStep(0)
                  }}
                >
                  <Icons.Plus className="h-4 w-4 me-2" />
                  {goals.length === 0 ? tr("iepapp.g.addFirst") : tr("iepapp.g.addAnother")}
                </Button>
              )}

              <div className="flex gap-3">
                <Button variant="outline" onClick={() => setStep("areas")}>
                  {tr("iepapp.g.back")}
                </Button>
                <Button onClick={() => setStep("review")} disabled={goals.length === 0 || draft !== null}>
                  {tr("iepapp.g.reviewPlan")}
                </Button>
              </div>
            </div>
          )}

          {step === "review" && (
            <Card>
              <CardHeader>
                <CardTitle>{tr("iepapp.g.reviewTitle", { name: person.name ?? "" })}</CardTitle>
                <CardDescription>
                  {tr(goals.length === 1 ? "iepapp.g.goalsOne" : "iepapp.g.goalsOther", { n: goals.length })}
                  {areas.length > 0 ? ` · ${tr("iepapp.g.supportAreasList", { areas: areas.join(", ") })}` : ""}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <ul className="space-y-3 text-sm">
                  {goals.map((g, i) => (
                    <li key={i} className="rounded-lg border p-4">
                      <p className="font-semibold">{g.goal_description}</p>
                      <p className="text-muted-foreground">
                        {tr("iepapp.g.fromTo", { from: g.baseline ?? "", to: g.target_metric, measurement: measureLabel(g.measurement) })}
                      </p>
                    </li>
                  ))}
                </ul>

                {submitError && (
                  <p role="alert" className="p-4 rounded-lg border border-destructive/30 bg-destructive/10 text-sm text-destructive">
                    {submitError}
                  </p>
                )}

                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setStep("goals")}>
                    {tr("iepapp.g.back")}
                  </Button>
                  <Button onClick={createPlan} disabled={isSubmitting}>
                    {isSubmitting ? tr("iepapp.g.creating") : tr("iepapp.g.createPlan")}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  )
}
