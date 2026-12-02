"use client"

import { useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { MAX_MESSAGE_CHARS, type ChatTurn } from "@/lib/companion"
import { calmMessage } from "@/lib/calm"
import { useT } from "@/components/language-provider"

export function CompanionChat({ learners }: { learners: { id: string; name: string; consented: boolean }[] }) {
  const tr = useT()
  const [learnerId, setLearnerId] = useState("")
  // Conversation lives only in this component's memory.
  const [turns, setTurns] = useState<(ChatTurn & { crisis?: boolean; sources?: { n: number; question: string }[] })[]>([])
  const [draft, setDraft] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [remaining, setRemaining] = useState<number | null>(null)

  async function send(e: React.FormEvent) {
    e.preventDefault()
    const text = draft.trim()
    if (!text || busy) return

    const next = [...turns, { role: "user" as const, content: text }]
    setTurns(next)
    setDraft("")
    setBusy(true)
    setError(null)

    try {
      const res = await fetch("/api/companion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: next.map(({ role, content }) => ({ role, content })),
          learner_id: learnerId || undefined,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || tr("ask.wentWrong"))
      setTurns([...next, { role: "assistant", content: data.reply, crisis: data.crisis, sources: data.sources }])
      if (typeof data.remainingToday === "number") setRemaining(data.remainingToday)
    } catch (err) {
      setTurns(turns)
      setDraft(text)
      setError(calmMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-label={tr("companion.chat.label")} className="space-y-4">
      <ol aria-live="polite" className="space-y-3">
        {turns.map((turn, i) => (
          <li
            key={i}
            className={`rounded-lg p-4 text-sm whitespace-pre-wrap ${
              turn.role === "user"
                ? "bg-secondary ml-8"
                : turn.crisis
                  ? "border-2 border-destructive/40 bg-destructive/5 mr-8"
                  : "border bg-card mr-8"
            }`}
          >
            <span className="sr-only">{turn.role === "user" ? tr("companion.chat.youSaid") : tr("companion.chat.companionSaid")}</span>
            {turn.crisis ? <span lang="en">{turn.content}</span> : turn.content}
            {turn.sources && turn.sources.length > 0 && (
              <span className="mt-3 block border-t pt-2 text-xs text-muted-foreground">
                {tr("companion.chat.sources")}{" "}
                {turn.sources.map((s) => (
                  <span key={s.n} className="block">
                    [{s.n}]{" "}
                    <Link href={`/ask?q=${encodeURIComponent(s.question)}`} className="text-primary hover:underline">
                      {s.question}
                    </Link>
                  </span>
                ))}
              </span>
            )}
          </li>
        ))}
        {busy && <li className="text-sm text-muted-foreground">{tr("companion.chat.thinking")}</li>}
      </ol>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="space-y-2 text-sm">
        <label htmlFor="companion-learner" className="font-medium">
          {tr("companion.chat.includeGoals")}
        </label>
        <select
          id="companion-learner"
          value={learnerId}
          onChange={(e) => setLearnerId(e.target.value)}
          className="w-full px-3 py-2 border rounded-lg bg-background"
        >
          <option value="">{tr("companion.chat.shareNone")}</option>
          {learners
            .filter((l) => l.consented)
            .map((l) => (
              <option key={l.id} value={l.id}>
                {tr("companion.chat.shareYes", { name: l.name.trim().split(/\s+/)[0] })}
              </option>
            ))}
        </select>
        <p className="text-xs text-muted-foreground">
          {tr("companion.chat.sharingOff")}{" "}
          {learners.map((l, i) => (
            <span key={l.id}>
              {i > 0 && " · "}
              <Link href={`/companion/consent/${l.id}`} className="text-primary hover:underline">
                {l.consented ? tr("companion.chat.manageSharing", { name: l.name }) : tr("companion.chat.setUpSharing", { name: l.name })}
              </Link>
            </span>
          ))}
        </p>
      </div>

      <form onSubmit={send} className="space-y-2">
        <label htmlFor="companion-input" className="text-sm font-medium">
          {tr("companion.chat.yourMessage")}
        </label>
        <textarea
          id="companion-input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={MAX_MESSAGE_CHARS}
          rows={3}
          placeholder={tr("companion.chat.placeholder")}
          className="w-full px-3 py-2 border rounded-lg bg-background"
        />
        <div className="flex items-center justify-between gap-4">
          <span className="text-xs text-muted-foreground">
            {remaining !== null ? tr("companion.chat.remaining", { n: remaining }) : tr("companion.chat.noNames")}
          </span>
          <Button type="submit" disabled={busy || !draft.trim()}>
            {tr("companion.chat.send")}
          </Button>
        </div>
      </form>
    </section>
  )
}
