"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

/** Owner-only: permanently removes one person and everything recorded for them. */
export function DeleteLearner({ learnerId, name }: { learnerId: string; name: string }) {
  const [confirm, setConfirm] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function remove() {
    setBusy(true)
    setError(null)
    const res = await fetch(`/api/learners/${learnerId}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirm }),
    }).catch(() => null)
    if (res?.ok) {
      window.location.assign("/dashboard")
      return
    }
    const data = await res?.json().catch(() => null)
    setError(data?.error ?? "Nothing was deleted. Check your connection and try again.")
    setBusy(false)
  }

  return (
    <div className="space-y-3 rounded-lg border border-destructive/40 p-4 text-sm">
      <p>
        This permanently deletes {name}&apos;s profile, plan, goals, check-ins, reports, uploaded documents and support
        team. It cannot be undone. You may want to{" "}
        <a href="/export" className="underline">
          download a copy
        </a>{" "}
        first.
      </p>
      <div className="space-y-1">
        <Label htmlFor="delete-learner-confirm">Type {name} to confirm</Label>
        <Input id="delete-learner-confirm" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" />
      </div>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      <Button variant="destructive" onClick={remove} disabled={busy || confirm.trim() !== name.trim()}>
        {busy ? "Deleting…" : `Delete ${name}`}
      </Button>
    </div>
  )
}
