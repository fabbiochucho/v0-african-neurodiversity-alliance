import { NextResponse } from "next/server"
import { staffForApi } from "@/lib/admin"
import { isSiteLanguage } from "@/lib/i18n"
import { allTranslations, toCsv } from "@/lib/i18n/review"

// Download every string in one language for a translator to review in a spreadsheet.
export async function GET(request: Request) {
  const staff = await staffForApi("translations.manage")
  if (staff instanceof NextResponse) return staff
  const lang = new URL(request.url).searchParams.get("lang")
  if (!isSiteLanguage(lang) || lang === "en") return NextResponse.json({ error: "Choose a language." }, { status: 400 })
  return new NextResponse(toCsv(await allTranslations(lang)), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="anda-translations-${lang}.csv"`,
    },
  })
}
