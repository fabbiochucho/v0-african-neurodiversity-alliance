// Localisation (brief §40-41). Site pages can be shown in the languages in
// SITE_LANGUAGES (chosen with the language picker); a learner's
// plan language (LANGUAGES) is English only for now. Education-context
// terminology only adjusts labels in the plan. No legal-compliance claims are made.
import { en, type MessageKey } from "./en"
import { fr } from "./fr"
import { pt } from "./pt"

export type { MessageKey }

/** Languages a learner's plan can be written in. */
export const LANGUAGES = [{ code: "en", label: "English" }] as const
export type LanguageCode = (typeof LANGUAGES)[number]["code"]

/** Languages the site itself can be shown in. Labels are in their own language. */
export const SITE_LANGUAGES = [
  { code: "en", label: "English" },
  { code: "fr", label: "Français" },
  { code: "pt", label: "Português" },
  { code: "sw", label: "Kiswahili" },
  { code: "ar", label: "العربية" },
  { code: "am", label: "አማርኛ" },
  { code: "ha", label: "Hausa" },
  { code: "yo", label: "Yorùbá" },
  { code: "ig", label: "Igbo" },
  { code: "pcm", label: "Naijá (Pidgin)" },
  { code: "es", label: "Español" },
  { code: "zh", label: "中文" },
  { code: "ru", label: "Русский" },
] as const
export type SiteLanguage = (typeof SITE_LANGUAGES)[number]["code"]
export const SITE_LANGUAGE_COOKIE = "anda-lang"

/**
 * Languages a native speaker has reviewed (see docs/TRANSLATIONS.md). Until a
 * language is listed here, every page shows the "translated automatically"
 * notice in it.
 */
export const REVIEWED_LANGUAGES: SiteLanguage[] = []

/**
 * Languages whose safety text (the crisis message, the AI consent wording and
 * the "AI, not a person" notice) a native speaker AND a clinician have signed
 * off. Until a language is listed here the crisis message is sent in that
 * language with the English original underneath.
 */
export const SAFETY_REVIEWED_LANGUAGES: SiteLanguage[] = []

/** Read right to left. */
export const RTL_LANGUAGES: readonly string[] = ["ar"]

// "ar-u-nu-latn": Arabic words with the same 0-9 digits as the rest of the page.
// "en-NG" for Pidgin: browsers differ on "pcm", and a server/browser mismatch breaks hydration.
const DATE_LOCALES: Record<SiteLanguage, string> = {
  en: "en-GB", fr: "fr-FR", pt: "pt-PT", sw: "sw", ar: "ar-u-nu-latn", am: "am", ha: "ha", yo: "yo", ig: "ig",
  pcm: "en-NG", es: "es", zh: "zh-CN", ru: "ru",
}

/** "rtl" or "ltr", for the dir attribute of a page or an email. */
export const dirOf = (lang: string): "rtl" | "ltr" => (RTL_LANGUAGES.includes(lang) ? "rtl" : "ltr")

/** The Intl locale for dates, numbers and lists in a site language. */
export function dateLocale(lang: string): string {
  return DATE_LOCALES[isSiteLanguage(lang) ? lang : "en"]
}

/** Every message key with its English text and its text in one language (for reviewers). Load the language first. */
export function translationTable(lang: string): { key: string; en: string; text: string }[] {
  return (Object.keys(en) as MessageKey[]).map((key) => ({ key, en: en[key], text: DICTIONARIES[lang]?.[key] ?? "" }))
}

export function isSiteLanguage(v: unknown): v is SiteLanguage {
  return typeof v === "string" && SITE_LANGUAGES.some((l) => l.code === v)
}

// Countries where another language is a better first guess than English.
// Only the two-letter country code from the host is used; the IP is never read.
// Nigeria stays English: a country code cannot tell Hausa, Yoruba, Igbo and Pidgin apart.
const COUNTRY_LANGUAGE: Record<string, SiteLanguage> = {}
for (const [lang, countries] of [
  ["fr", "BJ BF BI CM CF TD KM CG CD CI DJ GA GN MG ML NE SN TG DZ MA TN MR FR"],
  ["pt", "AO MZ CV GW ST PT BR"],
  ["sw", "TZ"],
  ["am", "ET"],
  ["ar", "EG LY SD SA AE QA KW BH OM JO IQ YE"],
  ["es", "GQ ES MX AR CO CL PE VE"],
  ["zh", "CN"],
  ["ru", "RU"],
] as const) {
  for (const c of countries.split(" ")) COUNTRY_LANGUAGE[c] = lang
}

/**
 * Which language to show. The person's own choice (the picker's cookie) always
 * wins. On a first visit: the browser's first language if the site has it and
 * it is not English, then the country the visit comes from, then English.
 * Also used for a Telegram user's language code.
 */
export function pickLanguage(chosen?: string | null, acceptLanguage?: string | null, country?: string | null): SiteLanguage {
  if (isSiteLanguage(chosen)) return chosen
  const browser = (acceptLanguage ?? "").split(/[,;_-]/)[0].trim().toLowerCase()
  if (browser !== "en" && isSiteLanguage(browser)) return browser
  return COUNTRY_LANGUAGE[(country ?? "").trim().toUpperCase()] ?? "en"
}

// English, French and Portuguese ship with every page. The others are one JSON
// file each (lib/i18n/locales), loaded only when someone uses that language.
type Dictionary = Partial<Record<string, string>>
const DICTIONARIES: Partial<Record<string, Dictionary>> = { en, fr, pt }
const LOADERS: Record<Exclude<SiteLanguage, "en" | "fr" | "pt">, () => Promise<{ default: Dictionary }>> = {
  sw: () => import("./locales/sw.json"),
  ar: () => import("./locales/ar.json"),
  am: () => import("./locales/am.json"),
  ha: () => import("./locales/ha.json"),
  yo: () => import("./locales/yo.json"),
  ig: () => import("./locales/ig.json"),
  pcm: () => import("./locales/pcm.json"),
  es: () => import("./locales/es.json"),
  zh: () => import("./locales/zh.json"),
  ru: () => import("./locales/ru.json"),
}
const loading: Partial<Record<string, Promise<void>>> = {}

export function languageLoaded(lang: string): boolean {
  return !isSiteLanguage(lang) || lang in DICTIONARIES
}

/** Load a language's text before using t() with it. Resolves at once for English, French and Portuguese. */
export function loadLanguage(lang: string): Promise<void> {
  if (languageLoaded(lang)) return Promise.resolve()
  return (loading[lang] ??= LOADERS[lang as keyof typeof LOADERS]().then((m) => {
    DICTIONARIES[lang] = m.default
  }))
}

/** A short stable id for an English sentence; "api.<id>" is its key in the JSON language files. */
export function textId(english: string): string {
  let h = 2166136261
  for (let i = 0; i < english.length; i++) h = Math.imul(h ^ english.charCodeAt(i), 16777619)
  return (h >>> 0).toString(16).padStart(8, "0")
}

/** A string from a JSON language file by its full key ("pathways.family.title", "api.1a2b3c4d"). */
export function extraText(lang: string, key: string): string | undefined {
  return lang === "en" || lang === "fr" || lang === "pt" ? undefined : DICTIONARIES[lang]?.[key]
}

/** t("plan.disclaimer", { plan: "IEP" }) -- falls back to English, then the key. */
export function t(key: MessageKey, vars: Record<string, string | number> = {}, lang: string = "en"): string {
  const template = DICTIONARIES[lang]?.[key] ?? en[key] ?? key
  return template.replace(/\{(\w+)\}/g, (_, name) => (name in vars ? String(vars[name]) : `{${name}}`))
}

export const EDUCATION_CONTEXTS = [
  { value: "nigeria_inclusive", label: "Nigeria: inclusive education" },
  { value: "kenya_cbc", label: "Kenya: Competency-Based Curriculum (CBC)" },
  { value: "south_africa_sias", label: "South Africa: SIAS" },
  { value: "uk_ehcp", label: "UK: EHCP" },
  { value: "us_idea_504", label: "US: IDEA / Section 504" },
  { value: "other", label: "Other" },
] as const
export type EducationContext = (typeof EDUCATION_CONTEXTS)[number]["value"]

export interface Terms {
  /** Full name of ANDA's plan in this context. */
  planName: string
  /** Short label used in buttons and headings. */
  planShort: string
  disclaimer: string
}

// Owner decision (Oct 2026): every name says the plan helps you prepare for
// the official process, never that it is the official plan (the UK EHCP
// wording is the pattern). Local educators should confirm each term.
const PLAN_TERMS: Record<EducationContext, { planName: string; planShort: string }> = {
  nigeria_inclusive: { planName: "Support plan (to help you prepare for IEP conversations with your school)", planShort: "Support Plan" },
  kenya_cbc: { planName: "Support plan (to help you prepare for IEP conversations under CBC)", planShort: "Support Plan" },
  south_africa_sias: { planName: "Support plan (to help you prepare for SIAS support conversations)", planShort: "Support Plan" },
  uk_ehcp: { planName: "Support plan (to help you prepare for EHCP conversations)", planShort: "Support Plan" },
  us_idea_504: { planName: "Support plan (to help you prepare for IEP or 504 meetings)", planShort: "Support Plan" },
  other: { planName: "Support plan", planShort: "Support Plan" },
}

export function isEducationContext(v: unknown): v is EducationContext {
  return typeof v === "string" && EDUCATION_CONTEXTS.some((c) => c.value === v)
}

export function termsFor(context: unknown, lang = "en"): Terms {
  const terms = PLAN_TERMS[isEducationContext(context) ? context : "other"]
  const planShort = t("plan.short", {}, lang)
  return { ...terms, planShort, disclaimer: t("plan.disclaimer", { plan: planShort }, lang) }
}
