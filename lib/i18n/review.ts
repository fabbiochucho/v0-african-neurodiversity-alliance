import { en } from "@/lib/i18n/en"
import { extraText, loadLanguage, textId, translationTable } from "@/lib/i18n"
import { API_TEXT } from "@/lib/i18n/api-text"
import { CRISIS_RESPONSE } from "@/lib/companion"
import { PATHWAYS } from "@/lib/pathways"
import { fr as pathwaysFr, pt as pathwaysPt } from "@/lib/i18n/messages/pathways"

/** safety: the crisis message, the AI consent wording and the "AI, not a person" notice. A clinician checks these too. */
export type TranslationRow = { key: string; en: string; text: string; safety: boolean }

const pathwayText = (list: typeof PATHWAYS): Record<string, string> =>
  Object.fromEntries(
    list.flatMap((p) => [
      [`pathways.${p.slug}.title`, p.title],
      [`pathways.${p.slug}.intro`, p.intro],
      ...p.steps.flatMap((s, i) => [
        [`pathways.${p.slug}.${i}.label`, s.label],
        [`pathways.${p.slug}.${i}.detail`, s.detail],
      ]),
    ]),
  )

/** Every English sentence the API routes send back (the French list is the full list). */
export const API_SENTENCES = Object.keys(API_TEXT.fr)

/**
 * Everything a language needs, as key -> English: the site strings, the pathway
 * text ("pathways.*") and the API sentences ("api.<textId>"). A language file in
 * lib/i18n/locales has exactly these keys.
 */
export function englishPack(): Record<string, string> {
  return { ...en, ...pathwayText(PATHWAYS), ...Object.fromEntries(API_SENTENCES.map((s) => [`api.${textId(s)}`, s])) }
}

export function isSafetyKey(key: string): boolean {
  return key.startsWith("screen.") || key === "companion.disclaimer" || key === "comm.crisisNotice" || key.startsWith("companion.consent.") || key === `api.${textId(CRISIS_RESPONSE)}` || (key.startsWith("api.") && /findahelpline/.test(englishPack()[key] ?? ""))
}

/** All text in one language beside its English, safety text first, for the reviewer page and CSV. */
export async function allTranslations(lang: string): Promise<TranslationRow[]> {
  await loadLanguage(lang)
  // The stored text, not the English fallback: a string that is rightly the same as English is not "missing".
  const stored = (key: string, frPt: Record<string, string> | undefined, k: string) => (frPt ? frPt[k] : extraText(lang, key)) ?? ""
  const pathwayDict = lang === "fr" ? pathwaysFr : lang === "pt" ? pathwaysPt : undefined
  const apiDict = lang === "fr" || lang === "pt" ? API_TEXT[lang] : undefined
  const pathwaysEn = pathwayText(PATHWAYS)
  const rows: TranslationRow[] = [
    ...translationTable(lang),
    ...Object.keys(pathwaysEn).map((key) => ({ key, en: pathwaysEn[key], text: stored(key, pathwayDict, key.slice("pathways.".length)) })),
    ...API_SENTENCES.map((s) => ({ key: `api.${textId(s)}`, en: s, text: stored(`api.${textId(s)}`, apiDict, s) })),
  ].map((r) => ({ ...r, safety: isSafetyKey(r.key) }))
  return rows.sort((a, b) => Number(b.safety) - Number(a.safety))
}

/** RFC 4180 CSV with a UTF-8 BOM so Excel shows accents and other scripts correctly. */
export function toCsv(rows: TranslationRow[]): string {
  const cell = (v: string) => `"${v.replace(/"/g, '""')}"`
  const lines = [["key", "safety_text", "english", "translation", "corrected"].join(",")]
  for (const r of rows) lines.push([r.key, r.safety ? "yes" : "", r.en, r.text, ""].map(cell).join(","))
  return "\uFEFF" + lines.join("\r\n") + "\r\n"
}
