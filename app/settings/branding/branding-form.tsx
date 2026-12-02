"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { contrastWithWhite, type Branding } from "@/lib/branding"
import { calmMessage } from "@/lib/calm"
import { useT } from "@/components/language-provider"

export function BrandingForm({ initial }: { initial: Branding | null }) {
  const router = useRouter()
  const tr = useT()
  const [accent, setAccent] = useState(initial?.accentColor ?? "#2a7a69")
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const ratio = /^#[0-9a-fA-F]{6}$/.test(accent) ? contrastWithWhite(accent) : 0

  return (
    <form
      className="space-y-5"
      onSubmit={async (e) => {
        e.preventDefault()
        setBusy(true)
        setMessage(null)
        try {
          const res = await fetch("/api/branding", { method: "POST", body: new FormData(e.currentTarget) })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) throw new Error(data.error || tr("settings.brand.saveFailed"))
          setMessage({ ok: true, text: tr("settings.brand.saved") })
          router.refresh()
        } catch (err) {
          setMessage({ ok: false, text: calmMessage(err, tr("state.saveFailed")) })
        } finally {
          setBusy(false)
        }
      }}
    >
      <label className="block text-sm font-medium space-y-1">
        <span>{tr("settings.brand.orgName")}</span>
        <input name="org_name" defaultValue={initial?.orgName ?? ""} maxLength={120} className="w-full px-3 py-2 border rounded-lg bg-background" />
      </label>

      <div className="space-y-1 text-sm">
        <label htmlFor="accent" className="font-medium">
          {tr("settings.brand.accent")}
        </label>
        <div className="flex items-center gap-3">
          <input id="accent" name="accent_color" type="color" value={accent} onChange={(e) => setAccent(e.target.value)} className="h-10 w-16 rounded border" />
          <span className="rounded px-3 py-1 text-white" style={{ background: accent }}>
            {tr("settings.brand.header")}
          </span>
          <span className={ratio >= 4.5 ? "text-muted-foreground" : "text-destructive"}>
            {tr(ratio >= 4.5 ? "settings.brand.contrastOk" : "settings.brand.contrastLow", { ratio: ratio.toFixed(1) })}
          </span>
        </div>
      </div>

      <div className="space-y-2 text-sm">
        <label htmlFor="logo" className="font-medium block">
          {tr("settings.brand.logo")}
        </label>
        {initial?.logoUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={initial.logoUrl} alt={tr("settings.brand.logoAlt")} className="max-h-14" />
        )}
        <input id="logo" name="logo" type="file" accept="image/png,image/jpeg,image/webp" />
        {initial?.logoUrl && (
          <label className="flex items-center gap-2">
            <input type="checkbox" name="remove_logo" value="1" /> {tr("settings.brand.removeLogo")}
          </label>
        )}
      </div>

      <Button type="submit" disabled={busy || ratio < 4.5}>
        {busy ? tr("settings.brand.saving") : tr("settings.brand.save")}
      </Button>
      {message && (
        <p role={message.ok ? "status" : "alert"} className={`text-sm ${message.ok ? "text-primary" : "text-destructive"}`}>
          {message.text}
        </p>
      )}
    </form>
  )
}
