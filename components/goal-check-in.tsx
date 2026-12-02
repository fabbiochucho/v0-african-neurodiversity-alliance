"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { calmMessage } from "@/lib/calm"
import { useT } from "@/components/language-provider"
import type { MessageKey } from "@/lib/i18n"

/** Log a 1-5 check-in against a goal, or mark it achieved. */
export function GoalCheckIn({ goalId, canMarkAchieved = true }: { goalId: string; canMarkAchieved?: boolean }) {
  const router = useRouter()
  const tr = useT()
  const [rating, setRating] = useState<number | null>(null)
  const [notes, setNotes] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function send(url: string, method: string, body: object) {
    setBusy(true)
    setError(null)
    try {
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || tr("journey.wentWrong"))
      setRating(null)
      setNotes("")
      router.refresh()
    } catch (err) {
      setError(calmMessage(err, tr("state.saveFailed")))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        if (rating) send("/api/progress/log", "POST", { goal_id: goalId, rating, notes: notes || null })
      }}
    >
      <fieldset>
        <legend className="text-sm font-medium mb-2">{tr("journey.checkin.how")}</legend>
        <div className="flex flex-wrap gap-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <label
              key={n}
              className={`cursor-pointer rounded-md border px-3 py-1.5 text-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring ${
                rating === n ? "border-primary bg-primary/10" : ""
              }`}
            >
              <input
                type="radio"
                name={`rating-${goalId}`}
                value={n}
                checked={rating === n}
                onChange={() => setRating(n)}
                className="sr-only"
              />
              {n} · {tr(`journey.rating.${n}` as MessageKey)}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block text-sm">
        <span className="sr-only">{tr("journey.checkin.notes")}</span>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder={tr("journey.checkin.placeholder")}
          rows={2}
          className="w-full px-3 py-2 border rounded-lg bg-background"
        />
      </label>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={busy || !rating} className="bg-primary hover:bg-primary/90">
          {busy ? tr("journey.saving") : tr("journey.checkin.save")}
        </Button>
        {canMarkAchieved && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => send(`/api/iep/goals/${goalId}`, "PUT", { status: "achieved" })}
          >
            {tr("journey.checkin.achieved")}
          </Button>
        )}
      </div>
    </form>
  )
}
