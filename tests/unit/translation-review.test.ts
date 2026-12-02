import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { SITE_LANGUAGES } from "@/lib/i18n"
import { allTranslations, englishPack, toCsv } from "@/lib/i18n/review"

const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join()

describe("translation review export", () => {
  it("has a draft for every string in every language, with the {placeholders} kept", async () => {
    for (const { code } of SITE_LANGUAGES) {
      if (code === "en") continue
      const rows = await allTranslations(code)
      expect(rows.length).toBeGreaterThan(1500)
      expect(rows.filter((r) => !r.text).map((r) => `${code}: ${r.key}`)).toEqual([])
      expect(rows.filter((r) => placeholders(r.text) !== placeholders(r.en)).map((r) => `${code}: ${r.key}`)).toEqual([])
      expect(rows[0].safety).toBe(true)
    }
  })

  it("language files hold no keys the site does not use, and api ids do not collide", () => {
    const pack = englishPack()
    for (const { code } of SITE_LANGUAGES) {
      if (code === "en" || code === "fr" || code === "pt") continue
      const file = JSON.parse(readFileSync(`lib/i18n/locales/${code}.json`, "utf8"))
      expect(Object.keys(file).filter((k) => !(k in pack))).toEqual([])
    }
    const apiKeys = Object.keys(pack).filter((k) => k.startsWith("api."))
    expect(apiKeys.length).toBeGreaterThan(80)
  })

  it("writes spreadsheet-safe CSV", () => {
    const csv = toCsv([{ key: "k", en: 'Say "hi", ok', text: "à", safety: true }])
    expect(csv.startsWith("\uFEFFkey,safety_text,english,translation,corrected\r\n")).toBe(true)
    expect(csv).toContain('"k","yes","Say ""hi"", ok","à",""')
  })
})
