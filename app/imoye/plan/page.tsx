import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Navigation } from "@/components/navigation"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { ImoyePlanImport } from "@/components/imoye-plan-import"
import { ImoyeCurriculumImport } from "@/components/imoye-curriculum-import"

// A learner's written plan in IMOYE (scripts/075): the detail behind each
// target, the term plan week by week, guidance, review dates and the reports
// written before the team used the app. Every query runs as the signed-in
// person, so the database rules decide what they see: only learners whose
// IMOYE team they are on. Parents load a plan file here; changes after that
// are made in the app.

export const metadata: Metadata = { title: "ÌMÒYE plan", robots: { index: false } }

type Learner = { id: string; name: string }
type Item = { id: string; kind: string; target_id: string | null; code: string | null; title: string; starts_on: string | null; body: string; source: string | null; updated_at: string; created_at: string }

const STATUS: Record<string, string> = { active: "Working on it", paused: "Paused", mastered: "Mastered" }
const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })

function Fold({ title, note, body, open }: { title: string; note?: string; body: string; open?: boolean }) {
  return (
    <details open={open} className="border-t py-2 first:border-t-0">
      <summary className="cursor-pointer font-semibold">
        {title}
        {note ? <span className="font-normal text-muted-foreground"> · {note}</span> : null}
      </summary>
      <p className="whitespace-pre-wrap pt-2">{body || "Nothing written yet."}</p>
    </details>
  )
}

export default async function ImoyePlanPage(props: { searchParams: Promise<{ learner?: string }> }) {
  const { learner: picked } = await props.searchParams
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login?redirectTo=/imoye/plan")

  const { data: learnerRows } = await supabase.rpc("imoye_my_learners")
  const learners = (learnerRows ?? []) as Learner[]
  const learner = learners.find((l) => l.id === picked) ?? learners[0]

  if (!learner) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <main id="main-content" className="container mx-auto max-w-3xl space-y-4 px-4 py-12">
          <h1 className="text-4xl font-bold">ÌMÒYE plan</h1>
          <p>Nothing to show yet. This page shows a learner&apos;s plan once you are on their team in the ÌMÒYE phone app.</p>
        </main>
      </div>
    )
  }

  const [parent, plan, domains, targets, curricula, lines] = await Promise.all([
    supabase.rpc("imoye_is_parent", { p_learner: learner.id }),
    supabase.from("imoye_plan_items").select("*").eq("learner_id", learner.id).order("sort_order"),
    supabase.from("imoye_domains").select("id, name").eq("learner_id", learner.id).order("sort_order"),
    supabase.from("imoye_targets").select("id, domain_id, title, status").eq("learner_id", learner.id).order("created_at"),
    // Empty, not an error, until scripts/079 is run.
    supabase.from("imoye_curricula").select("id, name, year_group, chosen_at").eq("learner_id", learner.id).order("created_at"),
    supabase.from("imoye_curriculum_items").select("id, curriculum_id, subject, term, week, code, title, body").eq("learner_id", learner.id).order("sort_order").limit(4000),
  ])
  const allLines = (lines.data ?? []) as { id: string; curriculum_id: string; subject: string; term: string | null; week: number | null; code: string | null; title: string; body: string }[]
  const items = (plan.data ?? []) as Item[]
  const of = (kind: string) => items.filter((i) => i.kind === kind)
  const byDate = (a: Item, b: Item) => (a.starts_on ?? "9999").localeCompare(b.starts_on ?? "9999")
  const changed = (i: Item) => (i.updated_at > i.created_at ? `changed ${day(i.updated_at)}` : undefined)

  const today = new Date().toISOString().slice(0, 10)
  const weeks = of("week").sort(byDate)
  // This week is the latest week that has started.
  const thisWeek = weeks.filter((w) => w.starts_on && w.starts_on <= today).at(-1)
  const sources = [...new Set(of("guide").map((g) => g.source ?? "Guidance"))]

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main id="main-content" className="container mx-auto max-w-3xl space-y-6 px-4 py-12">
        <header className="space-y-2">
          <h1 className="text-4xl font-bold">ÌMÒYE plan</h1>
          <p className="text-lg">{learner.name}</p>
          <p className="text-muted-foreground">
            The plan the whole team works from. Parents change it in the ÌMÒYE app as results and reviews come in; a
            change shows here straight away.{" "}
            <Link href={`/imoye/records?learner=${learner.id}`} className="underline">
              See what the team has recorded
            </Link>
            .
          </p>
          {learners.length > 1 ? (
            <nav aria-label="Choose a learner" className="flex flex-wrap gap-x-4 gap-y-2">
              {learners.map((l) => (
                <Link key={l.id} href={`/imoye/plan?learner=${l.id}`} aria-current={l.id === learner.id ? "page" : undefined} className="underline aria-[current=page]:font-bold aria-[current=page]:no-underline">
                  {l.name}
                </Link>
              ))}
            </nav>
          ) : null}
        </header>

        {plan.error ? <p role="alert">The plan could not be loaded. Refresh the page to try again.</p> : null}
        {!plan.error && items.length === 0 ? <p>No plan has been loaded for {learner.name} yet.</p> : null}

        {weeks.length ? (
          <Card>
            <CardHeader>
              <h2 data-slot="card-title" className="font-semibold leading-none">Week by week</h2>
            </CardHeader>
            <CardContent>
              {weeks.map((w) => (
                <Fold key={w.id} title={w.title} note={w.id === thisWeek?.id ? "the latest week" : changed(w)} body={w.body} open={w.id === thisWeek?.id} />
              ))}
            </CardContent>
          </Card>
        ) : null}

        {of("goal").length ? (
          <Card>
            <CardHeader>
              <h2 data-slot="card-title" className="font-semibold leading-none">Goals</h2>
            </CardHeader>
            <CardContent className="space-y-4">
              {(domains.data ?? []).map((d) => {
                const mine = (targets.data ?? []).filter((t) => t.domain_id === d.id && items.some((i) => i.target_id === t.id))
                if (!mine.length) return null
                return (
                  <section key={d.id}>
                    <h3 className="font-semibold">{d.name}</h3>
                    {mine.map((t) => {
                      const g = items.find((i) => i.target_id === t.id)!
                      return (
                        <details key={t.id} className="border-t py-2 first:border-t-0">
                          <summary className="cursor-pointer">
                            {t.title} <Badge variant={t.status === "mastered" ? "default" : "secondary"}>{STATUS[t.status] ?? t.status}</Badge>
                            {changed(g) ? <span className="text-sm text-muted-foreground"> · {changed(g)}</span> : null}
                          </summary>
                          <p className="whitespace-pre-wrap pt-2">{g.body}</p>
                        </details>
                      )
                    })}
                  </section>
                )
              })}
            </CardContent>
          </Card>
        ) : null}

        {of("review").length ? (
          <Card>
            <CardHeader>
              <h2 data-slot="card-title" className="font-semibold leading-none">Reviews</h2>
            </CardHeader>
            <CardContent>
              {of("review").sort(byDate).map((r) => (
                <Fold key={r.id} title={r.title} note={r.starts_on ? day(r.starts_on) : "date to set"} body={r.body} />
              ))}
            </CardContent>
          </Card>
        ) : null}

        {sources.map((s) => (
          <Card key={s}>
            <CardHeader>
              <h2 data-slot="card-title" className="font-semibold leading-none">{s}</h2>
            </CardHeader>
            <CardContent>
              {of("guide").filter((g) => (g.source ?? "Guidance") === s).map((g) => (
                <Fold key={g.id} title={g.title.startsWith(s + ": ") ? g.title.slice(s.length + 2) : g.title} note={changed(g)} body={g.body} />
              ))}
            </CardContent>
          </Card>
        ))}

        {of("past_report").length ? (
          <Card>
            <CardHeader>
              <h2 data-slot="card-title" className="font-semibold leading-none">Reports from before the app</h2>
            </CardHeader>
            <CardContent>
              {of("past_report").sort(byDate).reverse().map((r) => (
                <Fold key={r.id} title={r.title} body={r.body} />
              ))}
            </CardContent>
          </Card>
        ) : null}

        {parent.data === true ? (
          <Card>
            <CardContent className="pt-6">
              <ImoyePlanImport learnerId={learner.id} learnerName={learner.name} />
            </CardContent>
          </Card>
        ) : null}

        {(curricula.data ?? []).map((c) => {
          const mine = allLines.filter((l) => l.curriculum_id === c.id)
          const subjects = [...new Set(mine.map((l) => l.subject))]
          return (
            <Card key={c.id}>
              <CardHeader>
                <h2 data-slot="card-title" className="font-semibold leading-none">
                  Curriculum: {c.name} {c.chosen_at ? <Badge>The one {learner.name} follows</Badge> : <Badge variant="secondary">Loaded, not chosen</Badge>}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {[c.year_group, `${mine.length} lines`].filter(Boolean).join(" · ")}. A parent chooses or removes a curriculum in the ÌMÒYE app, on the Learning tab.
                </p>
              </CardHeader>
              <CardContent>
                {subjects.map((s) => (
                  <details key={s} className="border-t py-2 first:border-t-0">
                    <summary className="cursor-pointer font-semibold">
                      {s} <span className="font-normal text-muted-foreground">· {mine.filter((l) => l.subject === s).length}</span>
                    </summary>
                    <ul className="list-disc space-y-1 pl-5 pt-2">
                      {mine.filter((l) => l.subject === s).map((l) => (
                        <li key={l.id}>
                          {[l.term, l.week ? `week ${l.week}` : null, l.code].filter(Boolean).join(" · ")}
                          {l.term || l.week || l.code ? ": " : ""}
                          {l.title}
                          {l.body ? <span className="text-muted-foreground">: {l.body}</span> : null}
                        </li>
                      ))}
                    </ul>
                  </details>
                ))}
              </CardContent>
            </Card>
          )
        })}

        {parent.data === true && !curricula.error ? (
          <Card>
            <CardContent className="pt-6">
              <ImoyeCurriculumImport learnerId={learner.id} learnerName={learner.name} />
            </CardContent>
          </Card>
        ) : null}
      </main>
    </div>
  )
}
