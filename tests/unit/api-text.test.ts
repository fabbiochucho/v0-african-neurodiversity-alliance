import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { API_TEXT, apiText } from "@/lib/i18n/api-text"
import { EXPERT_BUTTON_LABEL, HELP, LINK_FIRST } from "@/lib/telegram"

function routeFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? routeFiles(join(dir, e.name)) : e.name.endsWith(".ts") ? [join(dir, e.name)] : []))
}

const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join()

describe("API error text in French and Portuguese", () => {
  it("every te(\"…\") sentence in the routes has an fr and a pt entry", () => {
    const used = new Set<string>()
    for (const f of [...routeFiles("app/api"), "lib/api-error.ts"]) {
      for (const m of readFileSync(f, "utf8").matchAll(/(?<![\w.])(?:te|say)\(\s*(?:("(?:[^"\\\n]|\\.)+")|'([^'\n]+)')/g)) used.add(m[1] ? JSON.parse(m[1]) : m[2])
    }
    expect(used.size).toBeGreaterThan(50)
    for (const s of used) {
      expect(API_TEXT.fr[s], `fr: ${s}`).toBeTruthy()
      expect(API_TEXT.pt[s], `pt: ${s}`).toBeTruthy()
    }
  })

  it("covers the Telegram bot's own messages", () => {
    for (const s of [HELP, LINK_FIRST, EXPERT_BUTTON_LABEL, "This helped", "It didn't help"]) {
      expect(API_TEXT.fr[s], `fr: ${s}`).toBeTruthy()
      expect(API_TEXT.pt[s], `pt: ${s}`).toBeTruthy()
    }
    // The commands must survive translation: people type them.
    for (const lang of ["fr", "pt"] as const) expect(API_TEXT[lang][HELP]).toMatch(/\n\/mine [^]*\n\/stop /)
  })

  it("covers the validation sentences the routes pass on from lib/", () => {
    // Routes send these through te(variable), so the scan above can't see them.
    for (const f of ["lib/branding.ts", "lib/team-permissions.ts", "lib/learner-records.ts"]) {
      for (const m of readFileSync(f, "utf8").matchAll(/\berror: "([^"\n]+)"/g)) {
        expect(API_TEXT.fr[m[1]], `fr: ${m[1]}`).toBeTruthy()
        expect(API_TEXT.pt[m[1]], `pt: ${m[1]}`).toBeTruthy()
      }
    }
  })

  it("fr and pt have the same sentences and keep the {placeholders}", () => {
    expect(Object.keys(API_TEXT.pt).sort()).toEqual(Object.keys(API_TEXT.fr).sort())
    for (const lang of ["fr", "pt"] as const) {
      for (const [english, text] of Object.entries(API_TEXT[lang])) expect(placeholders(text), `${lang}: ${english}`).toBe(placeholders(english))
    }
  })

  it("falls back to English, and fills placeholders", () => {
    expect(apiText("unknown sentence", "fr")).toBe("unknown sentence")
    expect(apiText("Please sign in again.", "en")).toBe("Please sign in again.")
    expect(apiText("Please sign in again.", "fr")).toBe("Veuillez vous reconnecter.")
    expect(apiText("Your plan includes {n} learner profiles.", "en", { n: 3 })).toBe("Your plan includes 3 learner profiles.")
    expect(apiText("Your plan includes {n} learner profiles.", "pt", { n: 3 })).toBe("O seu plano inclui 3 perfis de aluno.")
  })
})
