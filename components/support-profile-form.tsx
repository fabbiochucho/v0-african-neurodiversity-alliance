"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { ASSESSMENT_TYPES, SUPPORT_PROFILE_FIELDS, VOICE_SPEAKERS, type SupportProfile } from "@/lib/learner-records"
import { calmMessage } from "@/lib/calm"
import { useT } from "@/components/language-provider"

const field = "w-full px-3 py-2 border rounded-lg bg-background"

async function submit(form: HTMLFormElement, fallback: string): Promise<{ learner_id?: string }> {
  const res = await fetch("/api/learner-records", { method: "POST", body: new FormData(form) })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || fallback)
  return data
}

/** Create a new person with a support profile, or save a new version of an existing one. */
export function SupportProfileForm({
  learnerId,
  initial,
  addAssessmentNext = false,
}: {
  learnerId?: string
  initial?: SupportProfile
  addAssessmentNext?: boolean
}) {
  const tr = useT()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  return (
    <form
      className="space-y-5"
      onSubmit={async (e) => {
        e.preventDefault()
        setBusy(true)
        setError(null)
        try {
          const data = await submit(e.currentTarget, tr("planflow.saveError"))
          window.location.href = `/journey/${data.learner_id ?? learnerId}/profile${addAssessmentNext ? "?add=assessment#inputs-heading" : ""}`
        } catch (err) {
          setError(calmMessage(err, tr("planflow.saveError")))
          setBusy(false)
        }
      }}
    >
      <input type="hidden" name="record" value="support_profile" />
      {learnerId ? (
        <input type="hidden" name="learner_id" value={learnerId} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="text-sm font-medium space-y-1 sm:col-span-1">
            <span>{tr("planflow.form.name")}</span>
            <input name="new_name" required maxLength={100} className={field} />
          </label>
          <label className="text-sm font-medium space-y-1">
            <span>{tr("planflow.form.age")}</span>
            <input name="new_age" type="number" min={0} max={120} className={field} />
          </label>
          <label className="text-sm font-medium space-y-1">
            <span>{tr("planflow.form.country")}</span>
            <input name="new_country" maxLength={80} className={field} />
          </label>
        </div>
      )}

      {SUPPORT_PROFILE_FIELDS.map((f) => (
        <label key={f.key} className="block text-sm space-y-1">
          <span className="font-medium">{tr(`planflow.profileField.${f.key}.label` as const)}</span>
          <span className="block text-muted-foreground">{tr(`planflow.profileField.${f.key}.hint` as const)}</span>
          <textarea name={f.key} rows={3} maxLength={2000} defaultValue={initial?.[f.key] ?? ""} className={field} />
        </label>
      ))}

      <p className="text-xs text-muted-foreground">
        {tr("planflow.form.note")}
      </p>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" disabled={busy}>
        {busy ? tr("planflow.form.saving") : learnerId ? tr("planflow.form.saveVersion") : tr("planflow.form.create")}
      </Button>
    </form>
  )
}

/** Record an existing diagnosis, school assessment or plan (professional input). */
export function ExistingAssessmentForm({ learnerId }: { learnerId: string }) {
  const tr = useT()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault()
        setBusy(true)
        setError(null)
        try {
          await submit(e.currentTarget, tr("planflow.saveError"))
          window.location.reload()
        } catch (err) {
          setError(calmMessage(err, tr("planflow.saveError")))
          setBusy(false)
        }
      }}
    >
      <input type="hidden" name="record" value="assessment" />
      <input type="hidden" name="learner_id" value={learnerId} />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="text-sm font-medium space-y-1">
          <span>{tr("planflow.assess.type")}</span>
          <select name="record_type" required className={field}>
            {ASSESSMENT_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {tr(`planflow.assessType.${t.value}` as const)}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium space-y-1">
          <span>{tr("planflow.form.date")}</span>
          <input name="record_date" type="date" className={field} />
        </label>
        <label className="text-sm font-medium space-y-1">
          <span>{tr("planflow.assess.who")}</span>
          <input name="author" maxLength={200} placeholder={tr("planflow.assess.whoPlaceholder")} className={field} />
        </label>
        <label className="text-sm font-medium space-y-1">
          <span>{tr("planflow.assess.title")}</span>
          <input name="title" maxLength={300} className={field} />
        </label>
      </div>
      <label className="block text-sm font-medium space-y-1">
        <span>{tr("planflow.assess.summary")}</span>
        <textarea name="summary" required rows={4} maxLength={2000} className={field} />
      </label>
      <label className="block text-sm font-medium space-y-1">
        <span>{tr("planflow.assess.document")}</span>
        <input name="file" type="file" accept="application/pdf,image/png,image/jpeg" />
      </label>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" disabled={busy}>
        {busy ? tr("planflow.form.saving") : tr("planflow.assess.add")}
      </Button>
    </form>
  )
}

export function VoiceForm({ learnerId, name }: { learnerId: string; name: string }) {
  const tr = useT()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault()
        setBusy(true)
        setError(null)
        try {
          await submit(e.currentTarget, tr("planflow.saveError"))
          window.location.reload()
        } catch (err) {
          setError(calmMessage(err, tr("planflow.saveError")))
          setBusy(false)
        }
      }}
    >
      <input type="hidden" name="record" value="voice" />
      <input type="hidden" name="learner_id" value={learnerId} />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="text-sm font-medium space-y-1">
          <span>{tr("planflow.voice.who")}</span>
          <select name="speaker" required className={field}>
            {VOICE_SPEAKERS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.value === "learner" ? name : tr(`planflow.speaker.${s.value}` as const)}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium space-y-1">
          <span>{tr("planflow.form.date")}</span>
          <input name="record_date" type="date" className={field} />
        </label>
      </div>
      <label className="block text-sm font-medium space-y-1">
        <span>{tr("planflow.voice.words")}</span>
        <textarea
          name="summary"
          required
          rows={4}
          maxLength={2000}
          placeholder={tr("planflow.voice.placeholder")}
          className={field}
        />
      </label>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" disabled={busy}>
        {busy ? tr("planflow.form.saving") : tr("planflow.voice.add")}
      </Button>
    </form>
  )
}
