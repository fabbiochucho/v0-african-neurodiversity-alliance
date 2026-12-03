"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { calmMessage } from "@/lib/calm"
import { useT } from "@/components/language-provider"

// Account → Telegram. Only rendered when the bot is configured (app/account/page.tsx).
export function TelegramLink() {
  const tr = useT()
  const [openBefore, openAfter] = tr("account.tg.openRest").split("{link}")
  const [linked, setLinked] = useState<number | null>(null)
  const [link, setLink] = useState<{ url: string; minutes: number } | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch("/api/telegram/link")
      .then((r) => r.json())
      .then((d) => setLinked(typeof d.linked === "number" ? d.linked : 0))
      .catch(() => setLinked(0))
  }, [])

  async function call(method: "POST" | "DELETE") {
    setError(null)
    try {
      const res = await fetch("/api/telegram/link", { method })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || tr("ask.wentWrong"))
      if (method === "POST") setLink(data)
      else {
        setLinked(0)
        setLink(null)
      }
    } catch (err) {
      setError(calmMessage(err, tr("state.saveFailed")))
    }
  }

  return (
    <div className="space-y-3 text-sm">
      <p>{tr("account.tg.intro")}</p>
      {linked ? <p>{linked === 1 ? tr("account.tg.linkedOne") : tr("account.tg.linkedMany", { n: linked })}</p> : null}
      {link && (
        <p role="status">
          {openBefore}
          <a href={link.url} target="_blank" rel="noopener noreferrer" className="text-primary underline">
            {tr("account.tg.open")}
          </a>
          {openAfter.replace("{minutes}", String(link.minutes))}
        </p>
      )}
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={() => call("POST")}>
          {tr("account.tg.link")}
        </Button>
        {linked ? (
          <Button type="button" variant="outline" onClick={() => call("DELETE")}>
            {tr("account.tg.unlink")}
          </Button>
        ) : null}
      </div>
    </div>
  )
}
