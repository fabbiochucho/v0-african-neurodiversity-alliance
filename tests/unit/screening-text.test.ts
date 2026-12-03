import { describe, expect, it } from "vitest"
import { ADULT_QUESTIONS, FREQ_OPTIONS } from "@/lib/adult-check"
import { QUESTIONS } from "@/lib/early-check"
import { SITE_LANGUAGES, t } from "@/lib/i18n"
import { isSafetyKey } from "@/lib/i18n/review"
import { SCREENING_REVIEWED_LANGUAGES, screeningKey, screeningLang, screeningText } from "@/lib/i18n/screening-text"
import { SCREENING_OPTIONS, SCREENING_QUESTIONS } from "@/lib/screening"

// Every string a screening shows. "Yes / Sometimes / No / Not sure" are the early check's buttons (app/check/early-check.tsx).
const shown = [
  ...QUESTIONS.flatMap((q) => [q.text, q.note, q.area]),
  "Yes",
  "Sometimes",
  "No",
  "Not sure",
  ...ADULT_QUESTIONS.map((q) => q.text),
  ...FREQ_OPTIONS.map((o) => o.label),
  ...SCREENING_QUESTIONS.flatMap((q) => [q.selfText, q.observerText, q.domainLabel]),
  ...SCREENING_OPTIONS.map((o) => o.label),
].filter((s): s is string => Boolean(s))

describe("screening text", () => {
  it("has a translation row for every question, note, area and answer, with the English unchanged", () => {
    // If this fails after editing a question: the id comes from the English, so the old drafts no longer
    // apply. Add the new key to lib/i18n/messages/screening.ts and every language, and have it reviewed.
    for (const s of shown) expect(t(screeningKey(s), {}, "en"), s).toBe(s)
  })

  it("shows English in every language that has not been signed off", () => {
    const q = QUESTIONS[0].text
    for (const lang of SITE_LANGUAGES.map((l) => l.code)) {
      if (SCREENING_REVIEWED_LANGUAGES.includes(lang)) continue
      expect(screeningText(q, lang), lang).toBe(q)
      expect(screeningLang(lang), lang).toBe("en")
    }
  })

  it("shows the translation once a language is signed off", () => {
    const q = QUESTIONS[0].text
    expect(screeningLang("fr", ["fr"])).toBe("fr")
    expect(screeningText(q, "fr", ["fr"])).toBe(t(screeningKey(q), {}, "fr"))
    expect(screeningText(q, "fr", ["fr"])).not.toBe(q)
  })

  it("puts screening rows with the safety text in the reviewer's export", () => {
    expect(isSafetyKey(screeningKey(QUESTIONS[0].text))).toBe(true)
  })
})
