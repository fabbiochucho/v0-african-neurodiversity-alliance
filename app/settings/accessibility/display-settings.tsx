"use client"

import { useEffect, useState } from "react"
import { ThemeToggle } from "@/components/theme-toggle"
import { useT } from "@/components/language-provider"
import type { MessageKey } from "@/lib/i18n"
import {
  applyPreferences,
  DEFAULT_PREFERENCES,
  parsePreferences,
  PREFERENCE_OPTIONS,
  PREFERENCES_STORAGE_KEY,
  type PreferenceKey,
  type Preferences,
} from "@/lib/preferences"

export function DisplaySettings() {
  const tr = useT()
  const [prefs, setPrefs] = useState<Preferences>(DEFAULT_PREFERENCES)
  const [status, setStatus] = useState<string>("")

  useEffect(() => {
    try {
      setPrefs(parsePreferences(JSON.parse(localStorage.getItem(PREFERENCES_STORAGE_KEY) || "{}")))
    } catch {
      // ignore
    }
  }, [])

  async function update(key: PreferenceKey, value: string) {
    const next = parsePreferences({ ...prefs, [key]: value })
    setPrefs(next)
    applyPreferences(next)
    try {
      localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(next))
    } catch {
      // storage blocked: still applied for this visit
    }
    const res = await fetch("/api/preferences", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(next) }).catch(
      () => null,
    )
    setStatus(res?.ok ? tr("settings.display.savedBoth") : tr("settings.display.savedBrowser"))
  }

  return (
    <div className="space-y-6">
      <fieldset className="space-y-2">
        <legend className="font-semibold">{tr("settings.display.lightDark")}</legend>
        <ThemeToggle />
      </fieldset>
      {(Object.keys(PREFERENCE_OPTIONS) as PreferenceKey[]).map((key) => (
        <fieldset key={key} className="space-y-2">
          <legend className="font-semibold">{tr(`settings.display.${key}.title`)}</legend>
          <p className="text-sm text-muted-foreground">{tr(`settings.display.${key}.hint`)}</p>
          <div className="flex flex-wrap gap-2">
            {PREFERENCE_OPTIONS[key].map((o) => (
              <label
                key={o.value}
                className={`cursor-pointer rounded-md border px-3 py-1.5 text-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring ${
                  prefs[key] === o.value ? "border-primary bg-primary/10 font-medium" : ""
                }`}
              >
                <input
                  type="radio"
                  name={key}
                  value={o.value}
                  checked={prefs[key] === o.value}
                  onChange={() => update(key, o.value)}
                  className="sr-only"
                />
                {tr(`settings.display.opt.${o.value}` as MessageKey)}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <p role="status" className="text-sm text-muted-foreground">
        {status}
      </p>
    </div>
  )
}
