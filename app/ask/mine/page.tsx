import Link from "next/link"
import { redirect } from "next/navigation"
import { Navigation } from "@/components/navigation"
import { Badge } from "@/components/ui/badge"
import { createClient } from "@/lib/supabase/server"
import { t, type MessageKey } from "@/lib/i18n"
import { getSiteLanguage } from "@/lib/i18n/server"

export const dynamic = "force-dynamic"
export async function generateMetadata() {
  return { title: t("meta.askMine.title", {}, await getSiteLanguage()), robots: { index: false } }
}

const STATUS: Record<string, MessageKey> = { open: "askmine.status.open", answered: "askmine.status.answered", closed: "askmine.status.closed" }
const DATE_LOCALE = { en: "en-GB", fr: "fr-FR", pt: "pt-PT" }

export default async function MyQuestionsPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login?redirectTo=/ask/mine")

  // RLS: only this person's own questions.
  const { data } = await supabase
    .from("expert_questions")
    .select("id, question, status, answer, answered_at, created_at")
    .order("created_at", { ascending: false })
    .limit(50)
  const questions = data ?? []
  const lang = await getSiteLanguage()

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main id="main-content" className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="max-w-3xl mx-auto space-y-8">
          <header className="space-y-2">
            <h1 className="text-4xl font-bold">{t("askmine.title", {}, lang)}</h1>
            <p className="text-muted-foreground">{t("askmine.intro", {}, lang)}</p>
            <p>
              <Link href="/ask" className="text-primary underline">
                {t("askmine.askAnother", {}, lang)}
              </Link>
            </p>
          </header>
          {questions.length === 0 ? (
            <p className="text-muted-foreground">{t("askmine.empty", {}, lang)}</p>
          ) : (
            <ul className="space-y-4">
              {questions.map((q) => (
                <li key={q.id} className="rounded-lg border p-5 space-y-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <Badge variant={q.status === "answered" ? "default" : "outline"}>{STATUS[q.status] && t(STATUS[q.status], {}, lang)}</Badge>
                    <span>{t("askmine.sent", { date: new Date(q.created_at).toLocaleDateString(DATE_LOCALE[lang]) }, lang)}</span>
                  </div>
                  <p className="font-medium whitespace-pre-wrap">{q.question}</p>
                  {q.answer && (
                    <div className="rounded-lg bg-secondary p-4 text-sm whitespace-pre-wrap">
                      <span className="sr-only">{t("askmine.expertReply", {}, lang)} </span>
                      {q.answer}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </div>
  )
}
