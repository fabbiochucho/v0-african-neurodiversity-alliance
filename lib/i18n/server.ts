import { cookies, headers } from "next/headers"
import { pickLanguage, SITE_LANGUAGE_COOKIE, type SiteLanguage } from "@/lib/i18n"

/** The visitor's site language: their own choice (the picker's cookie), else a first guess from the browser language and country. */
export async function getSiteLanguage(): Promise<SiteLanguage> {
  const h = await headers()
  return pickLanguage((await cookies()).get(SITE_LANGUAGE_COOKIE)?.value, h.get("accept-language"), h.get("x-vercel-ip-country"))
}
