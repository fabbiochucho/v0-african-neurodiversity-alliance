import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { isSiteLanguage } from "@/lib/i18n"
import { saveLanguage } from "@/lib/account-language"

// POST /api/account/language { lang }  The language picker calls this so a
// signed-in person's choice is remembered for emails. Signed out: nothing to do.
export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return new NextResponse(null, { status: 204 })
  const lang = (await request.json().catch(() => null))?.lang
  if (!isSiteLanguage(lang)) return NextResponse.json({ error: "Unknown language." }, { status: 400 })
  await saveLanguage(user.id, lang)
  return new NextResponse(null, { status: 204 })
}
