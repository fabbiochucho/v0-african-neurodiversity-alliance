"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { calmMessage } from "@/lib/calm"
import { useT } from "@/components/language-provider"

export function AcceptInviteButton({ inviteId, token }: { inviteId: string; token: string }) {
  const tr = useT()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function accept() {
    setBusy(true)
    setError(null)
    try {
      const res = await fetch(`/api/team/${inviteId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(tr("teamdash.accept.failed"))
      window.location.href = data.learner_id ? `/journey/${data.learner_id}` : "/dashboard"
    } catch (err) {
      setError(calmMessage(err))
      setBusy(false)
    }
  }

  return (
    <div className="space-y-2">
      <Button onClick={accept} disabled={busy}>
        {busy ? tr("teamdash.accept.accepting") : tr("teamdash.accept.accept")}
      </Button>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
