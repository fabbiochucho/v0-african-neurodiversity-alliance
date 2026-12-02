import { describe, expect, it } from "vitest"
import { t } from "@/lib/i18n"
import { PROVIDERS } from "@/lib/ai"
import { CONSENT_FIELDS, CONSENT_TEXT, CRISIS_RESPONSE, DISCLAIMER, NOT_SHARED } from "@/lib/companion"
import { apiText, crisisText } from "@/lib/i18n/api-text"
import { loadLanguage, SAFETY_REVIEWED_LANGUAGES, SITE_LANGUAGES } from "@/lib/i18n"
import { fr, pt } from "@/lib/i18n/messages/companion"

describe("AI notice and consent wording", () => {
  it("English keys match the wording in lib/companion.ts and lib/ai.ts", () => {
    expect(t("companion.disclaimer")).toBe(DISCLAIMER)
    expect(CONSENT_FIELDS).toHaveLength(4)
    expect([0, 1, 2, 3].map((i) => t(`companion.consent.sent.${i}` as "companion.consent.sent.0"))).toEqual(CONSENT_FIELDS)
    expect(t("companion.consent.notSharedList")).toBe(NOT_SHARED.join(", ") + ".")
    expect(t("companion.consent.whyText")).toBe(CONSENT_TEXT.why)
    expect(t("companion.consent.withdrawText")).toBe(CONSENT_TEXT.withdraw)
    for (const id of ["cloudflare", "anthropic"] as const) {
      expect(t(`companion.consent.recipient.${id}`)).toBe(PROVIDERS[id].recipient)
      expect(t(`companion.consent.storage.${id}`)).toBe(PROVIDERS[id].storage)
    }
  })

  it("the crisis message keeps every step in every language", async () => {
    expect(apiText(CRISIS_RESPONSE, "en")).toBe(CRISIS_RESPONSE)
    expect(crisisText("en")).toBe(CRISIS_RESPONSE)
    const steps = (s: string) => s.split("\n").filter((l) => l.startsWith("- ")).length
    for (const { code: lang } of SITE_LANGUAGES) {
      if (lang === "en") continue
      await loadLanguage(lang)
      const text = apiText(CRISIS_RESPONSE, lang)
      expect(text, lang).not.toBe(CRISIS_RESPONSE)
      expect(steps(text), lang).toBe(steps(CRISIS_RESPONSE))
      expect(text, lang).toContain("https://findahelpline.com")
      expect(text, lang).toContain("/directory")
      // Until a clinician signs the language off, the English original follows the translation.
      expect(crisisText(lang).endsWith(CRISIS_RESPONSE), lang).toBe(!SAFETY_REVIEWED_LANGUAGES.includes(lang))
    }
    expect(apiText(CRISIS_RESPONSE, "fr")).toMatch(/une IA/)
    expect(apiText(CRISIS_RESPONSE, "pt")).toMatch(/uma IA/)
  })

  it("French and Portuguese still say it is an AI, not a person, and not a diagnostic tool", () => {
    expect(fr["companion.disclaimer"]).toMatch(/une IA, pas avec une personne/)
    expect(fr["companion.disclaimer"]).toMatch(/diagnosti/)
    expect(pt["companion.disclaimer"]).toMatch(/uma IA, não com uma pessoa/)
    expect(pt["companion.disclaimer"]).toMatch(/diagnosti|diagnósti/)
  })
})
