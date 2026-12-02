import { describe, expect, it } from "vitest"
import { t } from "@/lib/i18n"
import { PROVIDERS } from "@/lib/ai"
import { CONSENT_FIELDS, CONSENT_TEXT, DISCLAIMER, NOT_SHARED } from "@/lib/companion"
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

  it("French and Portuguese still say it is an AI, not a person, and not a diagnostic tool", () => {
    expect(fr["companion.disclaimer"]).toMatch(/une IA, pas avec une personne/)
    expect(fr["companion.disclaimer"]).toMatch(/diagnosti/)
    expect(pt["companion.disclaimer"]).toMatch(/uma IA, não com uma pessoa/)
    expect(pt["companion.disclaimer"]).toMatch(/diagnosti|diagnósti/)
  })
})
