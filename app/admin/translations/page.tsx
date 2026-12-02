import Link from "next/link"
import { Navigation } from "@/components/navigation"
import { requireStaff } from "@/lib/admin"
import { isSiteLanguage, REVIEWED_LANGUAGES, RTL_LANGUAGES, SAFETY_REVIEWED_LANGUAGES, SITE_LANGUAGES } from "@/lib/i18n"
import { allTranslations } from "@/lib/i18n/review"

export const dynamic = "force-dynamic"
export const metadata = { title: "Translations | ANDA", robots: { index: false } }

export default async function TranslationsPage(props: { searchParams: Promise<{ lang?: string }> }) {
  await requireStaff("translations.manage")
  const { lang: asked } = await props.searchParams
  const lang = isSiteLanguage(asked) && asked !== "en" ? asked : "fr"
  const label = SITE_LANGUAGES.find((l) => l.code === lang)!.label
  const rows = await allTranslations(lang)
  const status = (list: readonly string[]) => (list.includes(lang) ? "signed off" : "not yet signed off")

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main id="main-content" className="container mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <header className="space-y-2">
          <h1 className="text-3xl font-bold">Translations for review</h1>
          <nav aria-label="Language" className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
            {SITE_LANGUAGES.filter((l) => l.code !== "en").map((l) => (
              <Link
                key={l.code}
                href={`/admin/translations?lang=${l.code}`}
                lang={l.code}
                aria-current={l.code === lang ? "page" : undefined}
                className={l.code === lang ? "font-semibold" : "text-primary underline"}
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <p className="text-muted-foreground max-w-3xl">
            <span lang={lang}>{label}</span>: {rows.length} strings, {rows.filter((r) => !r.text).length} missing. Native-speaker
            review: {status(REVIEWED_LANGUAGES)}. Safety text (clinician and native speaker): {status(SAFETY_REVIEWED_LANGUAGES)}.
            Every language started as a machine draft. The safety text is listed first: the crisis message, the AI consent
            wording and the “AI, not a person” notice. Send the CSV to a native speaker, and the safety rows to a
            clinician as well; they fill in the “corrected” column and send it back (see docs/TRANSLATIONS.md).
          </p>
          <p>
            <a href={`/admin/translations/csv?lang=${lang}`} className="text-primary underline">
              Download the <span lang={lang}>{label}</span> CSV for reviewers
            </a>{" "}
            · <Link href="/admin" className="text-primary underline">Admin dashboard</Link>
          </p>
        </header>
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-muted text-start">
              <tr>
                <th className="p-2 font-medium">Key</th>
                <th className="p-2 font-medium">English</th>
                <th className="p-2 font-medium" lang={lang}>{label}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key} className="border-t align-top">
                  <td className="p-2 font-mono text-xs">
                    {r.key}
                    {r.safety && <strong className="block font-sans text-destructive">Safety text</strong>}
                  </td>
                  <td className="p-2 whitespace-pre-wrap" lang="en">{r.en}</td>
                  <td className="p-2 whitespace-pre-wrap" lang={lang} dir={RTL_LANGUAGES.includes(lang) ? "rtl" : "ltr"}>
                    {r.text || <em className="text-destructive" lang="en">missing</em>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  )
}
