"use client"

// Celebration days (lib/season.ts): a greeting at the top of the page, the day's
// colours on the woven strips, and something falling down the screen once.
// The falling pieces are decoration: hidden from screen readers, never block a
// click, and do not show with reduced motion or the calm look (app/globals.css).
import { useEffect, useState } from "react"
import { X } from "lucide-react"
import { useT } from "@/components/language-provider"
import { createClient } from "@/lib/supabase/client"
import { countryFromText, FLAGS, season, type SeasonDay, type SeasonKey } from "@/lib/season"

// teal, terracotta, indigo, green threads of the strip. Decorative colours only: no text sits on them.
const THREADS: Record<Exclude<SeasonKey, "national">, string[]> = {
  christmas: ["#1f6b3a", "#a3271f", "#a3271f", "#1f6b3a"],
  newyear: ["#3b4a8c", "#e8b966", "#2b2420", "#3b4a8c"],
  easter: ["#8e7cc3", "#f3c6d3", "#6b579e", "#5e8a4a"],
  eid: ["#1f6b3a", "#d4a23c", "#2f8674", "#1f6b3a"],
}
const ICON: Record<SeasonKey, string> = { christmas: "🎄", newyear: "🎆", easter: "🐣", eid: "🌙", national: "🎉" }
const FALLING: Record<SeasonKey, string[]> = {
  christmas: ["🎄", "⭐", "🎁", "❄️", "🎄", "⭐", "🎁"],
  newyear: ["🎆", "✨", "🎉", "🎇", "✨", "🎊", "🎆"],
  easter: ["🥚", "🐣", "🥚", "🌷", "🥚", "🐥", "🥚"],
  eid: ["🌙", "⭐", "✨", "🌙", "⭐", "✨", "🌙"],
  national: ["🎉", "🎊", "🎉", "✨", "🎊", "🎉", "🎊"],
}

const pad = (n: number) => String(n).padStart(2, "0")

export function Season() {
  const tr = useT()
  const [today, setToday] = useState<{ day: string; s: SeasonDay; country: string | null } | null>(null)
  const [hidden, setHidden] = useState(false)
  const [fall, setFall] = useState(false)

  useEffect(() => {
    const now = new Date()
    let day = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
    let preview: string | null = null
    // Outside production, ?seasonDay=2026-12-25&seasonCountry=NG shows any day.
    if (process.env.NODE_ENV !== "production") {
      const q = new URLSearchParams(window.location.search)
      day = q.get("seasonDay") ?? day
      preview = q.get("seasonCountry")
    }
    const show = (country: string | null) => {
      const s = season(day, country)
      setToday(s ? { day, s, country } : null)
    }
    show(preview ?? sessionStorage.getItem("season-country"))
    if (preview) return
    // The country on the first of the person's own learner records, when they are signed in.
    let live = true
    const supabase = createClient()
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session) return sessionStorage.removeItem("season-country")
      const { data: rows } = await supabase.from("learner_profiles").select("country").eq("user_id", data.session.user.id).not("country", "is", null).order("created_at").limit(5)
      const country = (rows ?? []).map((r) => countryFromText(r.country)).find(Boolean) ?? null
      if (country) sessionStorage.setItem("season-country", country)
      else sessionStorage.removeItem("season-country")
      if (live) show(country)
    })
    return () => {
      live = false
    }
  }, [])

  const key = today?.s.key
  const country = today?.country
  const day = today?.day
  useEffect(() => {
    if (!key || !day) return
    setHidden(sessionStorage.getItem("season-hidden") === day)
    const colours = key === "national" ? FLAGS[country ?? ""] : THREADS[key]
    const names = ["--thread-teal", "--thread-terracotta", "--thread-indigo", "--thread-green"]
    const root = document.documentElement.style
    colours?.forEach((c, i) => root.setProperty(names[i], c))
    // Once a day in each browser tab, not on every page.
    if (sessionStorage.getItem("season-fell") !== day) {
      sessionStorage.setItem("season-fell", day)
      setFall(true)
      setTimeout(() => setFall(false), 5000)
    }
    return () => names.forEach((n) => root.removeProperty(n))
  }, [key, country, day])

  if (!today) return null
  const pieces = FALLING[today.s.key]
  return (
    <>
      {hidden ? null : (
        <div className="border-b border-border bg-secondary text-secondary-foreground">
          <div className="container mx-auto flex items-center justify-center gap-3 px-4 py-1.5 text-sm">
            <span aria-hidden="true">{ICON[today.s.key]}</span>
            <p className="font-medium">{tr(today.s.message, today.s.vars)}</p>
            <button
              type="button"
              aria-label={tr("season.hide")}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md hover:bg-background/60"
              onClick={() => {
                sessionStorage.setItem("season-hidden", today.day)
                setHidden(true)
              }}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
      {fall ? (
        <div aria-hidden="true" className="season-fall">
          {pieces.map((p, i) => (
            <span key={i} style={{ insetInlineStart: `${((i + 0.5) / pieces.length) * 100}%`, animationDelay: `${(i % 4) * 0.25}s`, fontSize: 28 + (i % 3) * 6 }}>
              {p}
            </span>
          ))}
        </div>
      ) : null}
    </>
  )
}
