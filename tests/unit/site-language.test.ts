import { describe, expect, it } from "vitest"
import { isSiteLanguage, pickLanguage, t } from "@/lib/i18n"
import { en } from "@/lib/i18n/en"
import { fr } from "@/lib/i18n/fr"
import { pt } from "@/lib/i18n/pt"

describe("site languages", () => {
  it("translates and falls back to English", () => {
    expect(t("nav.about", {}, "fr")).toBe("À propos")
    expect(t("nav.about", {}, "pt")).toBe("Sobre")
    expect(t("nav.about", {}, "xx")).toBe("About")
    expect(t("plan.title", { name: "Ada", plan: "PEI" }, "fr")).toBe("PEI de Ada")
  })

  it("only accepts known languages from the cookie", () => {
    expect(isSiteLanguage("fr")).toBe(true)
    expect(isSiteLanguage("de")).toBe(false)
    expect(isSiteLanguage(undefined)).toBe(false)
  })

  it("uses the person's choice first, then the browser language, then the country", () => {
    expect(pickLanguage("en", "fr-FR,fr;q=0.9", "SN")).toBe("en")
    expect(pickLanguage(undefined, "pt-PT,pt;q=0.9,en;q=0.8", "NG")).toBe("pt")
    expect(pickLanguage(undefined, "en-US,en;q=0.9", "SN")).toBe("fr")
    expect(pickLanguage(undefined, "en-US", "mz")).toBe("pt")
    expect(pickLanguage("de", "en-GB", "NG")).toBe("en")
    expect(pickLanguage(null, null, null)).toBe("en")
    // Other languages: the browser (or a Telegram language code), then the country.
    expect(pickLanguage(undefined, "sw-TZ,sw;q=0.9,en;q=0.8", "KE")).toBe("sw")
    expect(pickLanguage(undefined, "pcm", "NG")).toBe("pcm")
    expect(pickLanguage(undefined, "zh-Hans-CN", null)).toBe("zh")
    expect(pickLanguage(undefined, "en-US", "ET")).toBe("am")
    expect(pickLanguage(undefined, "en-US", "EG")).toBe("ar")
    expect(pickLanguage(undefined, "en-NG", "NG")).toBe("en")
    expect(pickLanguage(undefined, "de-DE", "DE")).toBe("en")
  })

  it("keeps the same placeholders as English", () => {
    const vars = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join()
    for (const dict of [fr, pt]) {
      for (const [key, value] of Object.entries(dict)) {
        expect(vars(value!), key).toBe(vars(en[key as keyof typeof en]))
      }
    }
  })
})
