"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { useT } from "@/components/language-provider"

export function WithdrawButton({ label, url, method, body }: { label: string; url: string; method: string; body?: object }) {
  const router = useRouter()
  const tr = useT()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  return (
    <span className="inline-flex items-center gap-2">
      <Button
        size="sm"
        variant="outline"
        disabled={busy}
        onClick={async () => {
          setBusy(true)
          setError(null)
          const res = await fetch(url, {
            method,
            headers: { "Content-Type": "application/json" },
            body: body ? JSON.stringify(body) : undefined,
          }).catch(() => null)
          setBusy(false)
          if (res?.ok) router.refresh()
          else setError(tr("account.privacy.failed"))
        }}
      >
        {label}
      </Button>
      {error && (
        <span role="alert" className="text-xs text-destructive">
          {error}
        </span>
      )}
    </span>
  )
}

export function DeleteAccount({ email }: { email: string }) {
  const tr = useT()
  const [confirmBefore, confirmAfter] = tr("account.privacy.del.confirm").split("{email}")
  const [step, setStep] = useState<"start" | "confirm">("start")
  const [typed, setTyped] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (step === "start") {
    return (
      <Button variant="outline" onClick={() => setStep("confirm")}>
        {tr("account.privacy.del.start")}
      </Button>
    )
  }

  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault()
        setBusy(true)
        setError(null)
        const res = await fetch("/api/account/delete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: typed }),
        }).catch(() => null)
        if (res?.ok) {
          window.location.href = "/?account=deleted"
          return
        }
        const data = await res?.json().catch(() => ({}))
        setError(data?.error || tr("account.privacy.del.failed"))
        setBusy(false)
      }}
    >
      <label className="block text-sm space-y-1">
        <span>
          {confirmBefore}
          <strong>{email}</strong>
          {confirmAfter}
        </span>
        <input
          type="email"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          autoComplete="off"
          className="w-full px-3 py-2 border rounded-lg bg-background"
        />
      </label>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" variant="destructive" disabled={busy || typed.trim().toLowerCase() !== email.toLowerCase()}>
          {busy ? tr("account.privacy.del.deleting") : tr("account.privacy.del.submit")}
        </Button>
        <Button type="button" variant="ghost" onClick={() => setStep("start")}>
          {tr("comm.cancel")}
        </Button>
      </div>
    </form>
  )
}
