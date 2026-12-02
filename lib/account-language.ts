import { createServiceClient } from "@/lib/supabase/service"
import { isSiteLanguage } from "@/lib/i18n"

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
