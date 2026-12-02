"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useT } from "@/components/language-provider"
import type { MessageKey } from "@/lib/i18n"

// The API answers in English; the status code picks the translated message.
const ERRORS: Record<number, MessageKey> = {
  400: "news.digest.error400",
  502: "news.digest.error502",
  503: "news.digest.error503",
}

export function DigestSignup() {
  const tr = useT()
  const [email, setEmail] = useState("")
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle")
  const [message, setMessage] = useState("")

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setState("sending")
    const res = await fetch("/api/digest/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    }).catch(() => null)
    if (res?.ok) {
      setState("done")
      setMessage(tr("news.digest.checkInbox"))
      setEmail("")
    } else {
      setState("error")
      setMessage(tr(ERRORS[res?.status ?? 0] ?? "news.digest.error"))
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <Label htmlFor="digest-email">{tr("news.digest.label")}</Label>
      <p className="text-sm text-muted-foreground">
        {tr("news.digest.text")}
      </p>
      <div className="flex flex-col sm:flex-row gap-2">
        <Input
          id="digest-email"
          type="email"
          required
          autoComplete="email"
          placeholder={tr("news.digest.placeholder")}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Button type="submit" disabled={state === "sending"}>
          {state === "sending" ? tr("news.digest.subscribing") : tr("news.digest.subscribe")}
        </Button>
      </div>
      {message && (
        <p role="status" className={`text-sm ${state === "error" ? "text-destructive" : "text-primary"}`}>
          {message}
        </p>
      )}
    </form>
  )
}
