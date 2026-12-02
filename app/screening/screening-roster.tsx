"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { SCREENING_OPTIONS, SCREENING_QUESTIONS, screeningFlag } from "@/lib/screening"
import { mapRemoteAssessmentResult } from "@/lib/federation/map-assessment-domains"
import { calmMessage } from "@/lib/calm"
import { useLang, useT } from "@/components/language-provider"
import { screeningLang, screeningText } from "@/lib/i18n/screening-text"
import { dateLocale } from "@/lib/i18n"


interface Screening {
  id: string
  learner_id: string
  kind: string
  areas: string[]
  source_note: string | null
  created_at: string
}

type Imported = { profileName: string; areas: string[]; note: string }

export function ScreeningRoster({
  learners,
  screenings,
  canImportInDepth,
  inDepthUpsell,
}: {
  learners: { id: string; name: string }[]
  screenings: Screening[]
  canImportInDepth: boolean
  inDepthUpsell: boolean
}) {
  const tr = useT()
  const lang = useLang()
  const sLang = screeningLang(lang)
  const st = (english: string) => screeningText(english, lang)
  const router = useRouter()
  const [open, setOpen] = useState<string | null>(null)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [imported, setImported] = useState<Imported[] | null>(null)

  async function post(body: object) {
    setBusy(true)
    setError(null)
    try {
      const res = await fetch("/api/screening", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || tr("roster.saveError"))
      setOpen(null)
      setAnswers({})
      router.refresh()
    } catch (err) {
      setError(calmMessage(err))
    } finally {
      setBusy(false)
    }
  }

  async function loadNeuRafiki() {
    setBusy(true)
    setError(null)
    try {
      const res = await fetch("/api/federation/import-assessment", { method: "POST" })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || tr("roster.reachError"))
      // Keep NeuRafiki's own reported risk level next to each area rather
      // than filtering by it here (that would be inventing a cut-off).
      const byProfile = new Map<string, { areas: string[]; parts: string[] }>()
      for (const m of mapRemoteAssessmentResult(data)) {
        const entry = byProfile.get(m.profileName) ?? { areas: [], parts: [] }
        entry.areas.push(m.domain)
        entry.parts.push(m.source.risk_level ? `${m.domain}: ${m.source.risk_level}` : m.domain)
        byProfile.set(m.profileName, entry)
      }
      setImported(
        Array.from(byProfile, ([profileName, entry]) => ({
          profileName,
          areas: entry.areas,
          note: `${profileName}. ${entry.parts.join("; ")}`,
        })),
      )
    } catch (err) {
      setError(calmMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      {canImportInDepth && (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <Button variant="outline" size="sm" disabled={busy} onClick={loadNeuRafiki}>
            {tr("roster.load")}
          </Button>
          {imported && <span className="text-muted-foreground">{tr("roster.found", { n: imported.length })}</span>}
        </div>
      )}
      {inDepthUpsell && (
        <p className="text-sm text-muted-foreground">
          {tr("roster.upsell")}{" "}
          <Link href="/iep/settings/subscription" className="text-primary hover:underline">
            {tr("roster.seePlans")}
          </Link>
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {learners.map((l) => {
        const latest = screenings.filter((s) => s.learner_id === l.id)
        return (
          <Card key={l.id}>
            <CardHeader>
              <CardTitle className="text-lg">{l.name}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              {latest.length === 0 ? (
                <p className="text-muted-foreground">{tr("roster.notScreened")}</p>
              ) : (
                <ul className="space-y-1">
                  {latest.slice(0, 3).map((s) => (
                    <li key={s.id}>
                      <span className="text-muted-foreground">
                        {new Date(s.created_at).toLocaleDateString(dateLocale(lang))} ·{" "}
                        {s.kind === "neurafiki" ? `${tr("roster.neurafikiAssessment")}${s.source_note ? ` (${s.source_note})` : ""}` : tr("roster.quick")}:
                      </span>{" "}
                      {s.kind === "neurafiki"
                        ? tr("roster.asReported")
                        : s.areas.length > 0
                          ? tr("roster.areas")
                              .split(/(\{areas\})/)
                              .map((part, i) =>
                                part === "{areas}" ? (
                                  <span key={i} lang="en">
                                    {s.areas.join(", ")}
                                  </span>
                                ) : (
                                  part
                                ),
                              )
                          : tr("roster.nothingOften")}
                    </li>
                  ))}
                </ul>
              )}

              {open === l.id ? (
                <form
                  className="space-y-4"
                  onSubmit={(e) => {
                    e.preventDefault()
                    post({ learner_id: l.id, kind: "quick", answers })
                  }}
                >
                  {SCREENING_QUESTIONS.map((q) => (
                    <fieldset key={q.id}>
                      <legend lang={sLang} className="font-medium">{st(q.observerText)}</legend>
                      <div className="flex gap-4 mt-1">
                        {SCREENING_OPTIONS.map((o) => (
                          <label key={o.value} lang={sLang} className="flex items-center gap-1.5">
                            <input
                              type="radio"
                              name={`${l.id}-${q.id}`}
                              checked={answers[q.id] === o.value}
                              onChange={() => setAnswers({ ...answers, [q.id]: o.value })}
                            />
                            {st(o.label)}
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  ))}
                  {Object.keys(answers).length === SCREENING_QUESTIONS.length && (
                    <p className="text-muted-foreground">{screeningFlag(answers, lang).summary}</p>
                  )}
                  <div className="flex gap-2">
                    <Button type="submit" size="sm" disabled={busy || Object.keys(answers).length < SCREENING_QUESTIONS.length}>
                      {tr("roster.save")}
                    </Button>
                    <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(null)}>
                      {tr("comm.cancel")}
                    </Button>
                  </div>
                </form>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setAnswers({})
                      setOpen(l.id)
                    }}
                  >
                    {tr("roster.quick")}
                  </Button>
                  {imported?.map((p) => (
                    <Button
                      key={p.profileName}
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => post({ learner_id: l.id, kind: "neurafiki", areas: p.areas, source_note: p.note })}
                    >
                      {tr("roster.attach", { name: p.profileName })}
                    </Button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
