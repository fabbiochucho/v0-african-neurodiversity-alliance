"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useT } from "@/components/language-provider"

/** Daily micro-log (brief §21): one tap per goal for today, no typing needed. */
export function MicroLog({ goals, loggedToday }: { goals: { id: string; goal_text: string }[]; loggedToday: string[] }) {
  const router = useRouter()
  const tr = useT()
  const [done, setDone] = useState<Set<string>>(new Set(loggedToday))
  const [error, setError] = useState<string | null>(null)

  async function log(goalId: string, rating: number) {
    setError(null)
    const res = await fetch("/api/progress/log", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ goal_id: goalId, rating, notes: null }),
    }).catch(() => null)
    if (res?.ok) {
      setDone(new Set(done).add(goalId))
      router.refresh()
    } else setError(tr("journey.micro.failed"))
  }

  if (goals.length === 0) return null
  return (
    <div className="space-y-2 text-sm">
      {goals.map((g) => (
        <div key={g.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-2">
          <span>{g.goal_text}</span>
          {done.has(g.id) ? (
            <span className="text-muted-foreground">{tr("journey.micro.logged")}</span>
          ) : (
            <span className="flex gap-1" role="group" aria-label={tr("journey.micro.how", { goal: g.goal_text })}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" onClick={() => log(g.id, n)} className="h-8 w-8 rounded-md border hover:bg-accent" aria-label={tr("journey.micro.outOf", { n })}>
                  {n}
                </button>
              ))}
            </span>
          )}
        </div>
      ))}
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
