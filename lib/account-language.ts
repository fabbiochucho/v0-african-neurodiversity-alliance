import { createServiceClient } from "@/lib/supabase/service"
import { isSiteLanguage, loadLanguage, pickLanguage, type SiteLanguage } from "@/lib/i18n"

/**
 * Remember someone's site language on their profile, so emails sent later by
 * the scheduled jobs can be written in it. Written with the service client and
 * only this one column, for the signed-in person the caller has already
 * identified. Never throws: the column arrives with scripts/068.
 */
export async function saveLanguage(userId: string, lang: string): Promise<void> {
  if (!isSiteLanguage(lang)) return
  try {
    await createServiceClient().from("profiles").update({ language: lang }).eq("id", userId).or(`language.is.null,language.neq.${lang}`)
  } catch {
    // not worth failing a page for
  }
}

/**
 * The language saved on someone's account, loaded and ready for t(); English if none is
 * saved or the lookup fails. For messages we send them when they are not on the site.
 */
export async function accountLanguage(userId: string): Promise<SiteLanguage> {
  try {
    // "*": naming the column would fail the whole query on a database without scripts/068.
    const { data } = await createServiceClient().from("profiles").select("*").eq("id", userId).maybeSingle()
    const lang = pickLanguage((data as { language?: string | null } | null)?.language)
    await loadLanguage(lang)
    return lang
  } catch {
    return "en"
  }
}
