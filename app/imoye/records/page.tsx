import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Navigation } from "@/components/navigation"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader } from "@/components/ui/card"

// What a learner's team has recorded in the IMOYE phone app (scripts/070), to
// read on the web. Read only: everything is added and changed in the app.
// Every query runs as the signed-in person, so the database rules decide what
// they see, exactly as in the app: only learners whose IMOYE team they are on.
// Chats, the fee and parents' private notes stay in the app.

export const metadata: Metadata = { title: "ÌMÒYE records", robots: { index: false } }

const CODE: Record<string, string> = {
  I: "Independent",
  V: "Visual support",
  G: "Verbal or gestural prompt",
  M: "Modelled",
  P: "Physical help",
  NR: "No reliable response",
  NA: "Not assessed",
}
const ATTENDANCE: Record<string, string> = { present: "Present", late: "Late", left_early: "Left early", absent: "Absent" }
const ROLE: Record<string, string> = {
  parent_admin: "Parent",
  co_parent: "Co-parent",
  class_teacher: "Class teacher",
  support_teacher: "Support teacher",
  caregiver: "Caregiver",
}

const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })

type Learner = { id: string; name: string; year_group: string | null; curriculum: string | null }
type Member = { user_id: string | null; first_name: string | null; last_name: string | null; role: string; status: string }

function Field({ label, text }: { label: string; text?: string | null }) {
  if (!text?.trim()) return null
  return (
    <p>
      <span className="font-semibold">{label}: </span>
      <span className="whitespace-pre-wrap">{text}</span>
    </p>
  )
}

export default async function ImoyePage(props: { searchParams: Promise<{ learner?: string }> }) {
  const { learner: picked } = await props.searchParams
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login?redirectTo=/imoye/records")

  const { data: learnerRows } = await supabase.rpc("imoye_my_learners")
  const learners = (learnerRows ?? []) as Learner[]
  const learner = learners.find((l) => l.id === picked) ?? learners[0]

  if (!learner) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <main id="main-content" className="container mx-auto max-w-3xl space-y-4 px-4 py-12">
          <h1 className="text-4xl font-bold">ÌMÒYE records</h1>
          <p>
            Nothing to show yet. This page shows what a learner&apos;s team records in the ÌMÒYE phone app, once you
            are on a team there.
          </p>
        </main>
      </div>
    )
  }

  const [team, reports, updates, domains, targets, checks, actions] = await Promise.all([
    supabase.rpc("imoye_team", { p_learner: learner.id }),
    supabase
      .from("imoye_daily_reports")
      .select("*, imoye_report_activities(id, activity, assistance_code, note, target_id), imoye_evidence_files(id)")
      .eq("learner_id", learner.id)
      .order("report_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(40),
    supabase.from("imoye_class_updates").select("*").eq("learner_id", learner.id).order("created_at", { ascending: false }).limit(30),
    supabase.from("imoye_domains").select("id, name").eq("learner_id", learner.id).order("sort_order"),
    supabase.from("imoye_targets").select("id, domain_id, title, status, mastered_at").eq("learner_id", learner.id).order("created_at"),
    supabase.from("imoye_parent_verifications").select("*").eq("learner_id", learner.id).order("verified_on", { ascending: false }).limit(30),
    supabase.from("imoye_weekly_actions").select("*").eq("learner_id", learner.id).order("week_start", { ascending: false }).limit(30),
  ])

  const members = (team.data ?? []) as Member[]
  const nameOf = (id: string | null) => {
    const m = members.find((x) => x.user_id === id)
    if (!m) return "someone no longer on the team"
    return [m.first_name, m.last_name].filter(Boolean).join(" ").trim() || ROLE[m.role] || "a team member"
  }
  const targetTitle = (id: string | null) => (targets.data ?? []).find((x) => x.id === id)?.title

  // A corrected report or update is replaced by its correction, as in the app.
  const current = <T extends { id: string; supersedes: string | null }>(rows: T[] | null) => {
    const replaced = new Set((rows ?? []).map((r) => r.supersedes).filter(Boolean))
    return (rows ?? []).filter((r) => !replaced.has(r.id))
  }
  const failed = [reports, updates, domains, targets, checks, actions].some((r) => r.error)

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main id="main-content" className="container mx-auto max-w-3xl space-y-6 px-4 py-12">
        <header className="space-y-2">
          <h1 className="text-4xl font-bold">ÌMÒYE records</h1>
          <p className="text-lg">
            {learner.name}
            {learner.year_group ? ` · ${learner.year_group}` : ""}
            {learner.curriculum ? ` · ${learner.curriculum}` : ""}
          </p>
          <p className="text-muted-foreground">
            This is what the team has recorded in the ÌMÒYE phone app. You can read it here; to add or change
            anything, use the app. Chats stay in the app.{" "}
            <Link href={`/imoye/plan?learner=${learner.id}`} className="underline">
              See the plan the team works from
            </Link>
            .
          </p>
          {learners.length > 1 ? (
            <nav aria-label="Choose a learner" className="flex flex-wrap gap-x-4 gap-y-2">
              {learners.map((l) => (
                <Link key={l.id} href={`/imoye/records?learner=${l.id}`} aria-current={l.id === learner.id ? "page" : undefined} className="underline aria-[current=page]:font-bold aria-[current=page]:no-underline">
                  {l.name}
                </Link>
              ))}
            </nav>
          ) : null}
        </header>

        {failed ? <p role="alert">Some records could not be loaded. Refresh the page to try again.</p> : null}

        <Card>
          <CardHeader>
            <h2 data-slot="card-title" className="font-semibold leading-none">Daily reports</h2>
          </CardHeader>
          <CardContent className="space-y-6">
            {current(reports.data).length === 0 ? <p className="text-muted-foreground">No daily reports yet.</p> : null}
            {current(reports.data).map((r) => (
              <article key={r.id} className="space-y-2 border-t pt-4 first:border-t-0 first:pt-0">
                <h3 className="flex flex-wrap items-center gap-2 font-semibold">
                  {day(r.report_date)}
                  <Badge variant="secondary">{ATTENDANCE[r.attendance] ?? r.attendance}</Badge>
                  {r.supersedes ? <Badge variant="outline">Corrected</Badge> : null}
                </h3>
                <p className="text-sm text-muted-foreground">
                  By {nameOf(r.author_id)}
                  {r.start_time && r.end_time ? ` · ${r.start_time.slice(0, 5)} to ${r.end_time.slice(0, 5)}` : ""}
                  {r.imoye_evidence_files?.length ? ` · ${r.imoye_evidence_files.length} photo or file in the app` : ""}
                </p>
                <Field label="Taught" text={r.taught} />
                <Field label="The learner showed" text={r.showed} />
                {r.imoye_report_activities?.length ? (
                  <ul className="list-disc space-y-1 pl-6">
                    {r.imoye_report_activities.map((a: { id: string; activity: string; assistance_code: string; note: string | null; target_id: string | null }) => (
                      <li key={a.id}>
                        {a.activity}: <strong>{CODE[a.assistance_code] ?? a.assistance_code}</strong>
                        {targetTitle(a.target_id) ? ` (target: ${targetTitle(a.target_id)})` : ""}
                        {a.note ? `. ${a.note}` : ""}
                      </li>
                    ))}
                  </ul>
                ) : null}
                <Field label="Notes" text={r.notes} />
                <Field label="Next" text={r.next_priorities} />
              </article>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 data-slot="card-title" className="font-semibold leading-none">Class updates and observations</h2>
          </CardHeader>
          <CardContent className="space-y-6">
            {current(updates.data).length === 0 ? <p className="text-muted-foreground">No class updates yet.</p> : null}
            {current(updates.data).map((u) => (
              <article key={u.id} className="space-y-2 border-t pt-4 first:border-t-0 first:pt-0">
                <h3 className="font-semibold">
                  {u.kind === "weekly_update" ? `Week of ${day(u.week_start ?? u.created_at)}` : `Observation, ${day(u.created_at)}`}
                </h3>
                <p className="text-sm text-muted-foreground">By {nameOf(u.author_id)}</p>
                <Field label="Subjects" text={u.subjects} />
                <Field label="Topics" text={u.topics} />
                <Field label="Homework" text={u.homework} />
                <Field label="Coming assessments" text={u.upcoming_assessments} />
                <Field label="Observation" text={u.observation} />
              </article>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 data-slot="card-title" className="font-semibold leading-none">Learning targets</h2>
          </CardHeader>
          <CardContent className="space-y-4">
            {(domains.data ?? []).length === 0 ? <p className="text-muted-foreground">No targets yet.</p> : null}
            {(domains.data ?? []).map((d) => (
              <section key={d.id} className="space-y-1">
                <h3 className="font-semibold">{d.name}</h3>
                <ul className="space-y-1">
                  {(targets.data ?? []).filter((x) => x.domain_id === d.id).map((x) => (
                    <li key={x.id} className="flex flex-wrap items-center gap-2">
                      {x.title}
                      <Badge variant={x.status === "mastered" ? "default" : "secondary"}>
                        {x.status === "mastered" ? `Mastered${x.mastered_at ? `, ${day(x.mastered_at)}` : ""}` : x.status === "paused" ? "Paused" : "Active"}
                      </Badge>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
            {(checks.data ?? []).length ? (
              <section className="space-y-1 border-t pt-4">
                <h3 className="font-semibold">Checked at home by a parent</h3>
                <ul className="list-disc space-y-1 pl-6">
                  {(checks.data ?? []).map((v) => (
                    <li key={v.id}>
                      {day(v.verified_on)}: {targetTitle(v.target_id) ?? "a target"}, <strong>{CODE[v.assistance_code] ?? v.assistance_code}</strong>
                      {v.note ? `. ${v.note}` : ""} ({nameOf(v.verified_by)})
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 data-slot="card-title" className="font-semibold leading-none">Weekly actions</h2>
          </CardHeader>
          <CardContent>
            {(actions.data ?? []).length === 0 ? <p className="text-muted-foreground">No actions yet.</p> : null}
            <ul className="space-y-1">
              {(actions.data ?? []).map((a) => (
                <li key={a.id} className="flex flex-wrap items-center gap-2">
                  {a.title}
                  <Badge variant={a.status === "done" ? "default" : "secondary"}>{a.status === "done" ? "Done" : a.status === "dropped" ? "Dropped" : "Open"}</Badge>
                  <span className="text-sm text-muted-foreground">
                    {a.owner_user_id ? nameOf(a.owner_user_id) : "No owner"}
                    {a.due_date ? ` · due ${day(a.due_date)}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 data-slot="card-title" className="font-semibold leading-none">The team</h2>
          </CardHeader>
          <CardContent>
            <ul className="space-y-1">
              {members.filter((m) => m.status === "active").map((m, i) => (
                <li key={m.user_id ?? i}>
                  {[m.first_name, m.last_name].filter(Boolean).join(" ").trim() || "A team member"}: {ROLE[m.role] ?? m.role}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
