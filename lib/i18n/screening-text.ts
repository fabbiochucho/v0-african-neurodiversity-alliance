import { t, textId, type MessageKey } from "@/lib/i18n"

/**
 * Screening questions, their notes, area names and answer labels (lib/early-check.ts,
 * lib/adult-check.ts, lib/screening.ts) have draft translations in every language, but a
 * draft is never shown: a wrongly worded question gives a wrong result. A language is added
 * here only after a translator AND a clinician have signed off its "screen." rows
 * (docs/TRANSLATIONS.md). Until then people see the English.
 * Answer values and scoring stay in English whatever is shown.
 */
export const SCREENING_REVIEWED_LANGUAGES: string[] = []

export const screeningKey = (english: string) => `screen.${textId(english)}` as MessageKey

/** The language the screening text is shown in for this site language: itself once reviewed, else English. */
export const screeningLang = (lang: string, reviewed: readonly string[] = SCREENING_REVIEWED_LANGUAGES) => (reviewed.includes(lang) ? lang : "en")

/** One screening string for display. */
export const screeningText = (english: string, lang: string, reviewed: readonly string[] = SCREENING_REVIEWED_LANGUAGES) =>
  screeningLang(lang, reviewed) === "en" ? english : t(screeningKey(english), {}, lang)
