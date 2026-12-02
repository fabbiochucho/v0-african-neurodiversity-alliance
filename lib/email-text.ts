import { dirOf, t, type MessageKey } from "@/lib/i18n"

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!)

/**
 * Text for an email in one language, already escaped for HTML (the values
 * filled into {placeholders} are escaped with it). Call loadLanguage(lang)
 * first when lang may be something other than English, French or Portuguese.
 */
export function emailText(lang: string) {
  return {
    /** Escaped, for the HTML body. */
    h: (key: MessageKey, vars?: Record<string, string | number>) => escapeHtml(t(key, vars, lang)),
    /** Plain, for the subject line. */
    plain: (key: MessageKey, vars?: Record<string, string | number>) => t(key, vars, lang),
    /** lang and dir attributes for the <html> element. */
    attrs: `lang="${lang}" dir="${dirOf(lang)}"`,
  }
}
