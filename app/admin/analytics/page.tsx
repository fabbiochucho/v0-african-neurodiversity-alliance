import Link from "next/link"
import { AdminPage } from "@/components/admin/admin-page"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { createServiceClient } from "@/lib/supabase/service"
import { requireStaff } from "@/lib/admin"

export const dynamic = "force-dynamic"
export const metadata = { title: "Analytics | ANDA admin", robots: { index: false } }

const PERIODS = [
  { key: "7", label: "Last 7 days", days: 7 },
  { key: "30", label: "Last 30 days", days: 30 },
  { key: "90", label: "Last 90 days", days: 90 },
  { key: "all", label: "All time", days: null },
] as const

// Shape returned by admin_analytics() (scripts/071_admin_insights.sql). Counts only.
interface Analytics {
  cohort: Record<"signed_up" | "confirmed" | "added_learner" | "set_goal" | "logged_checkin" | "on_a_plan", number>
  signed_in: Record<"today" | "week" | "month" | "returned", number>
  activity: Record<"checkins" | "people_checking_in" | "learners_added" | "community_posts" | "community_replies" | "expert_questions", number>
  by_language: Record<string, number>
  by_role: Record<string, number>
  by_learner_country: Record<string, number>
  signups: { week: string; n: number }[]
}

const COHORT_STEPS: { key: keyof Analytics["cohort"]; label: string }[] = [
  { key: "signed_up", label: "Signed up" },
  { key: "confirmed", label: "Confirmed email" },
  { key: "added_learner", label: "Added a learner" },
  { key: "set_goal", label: "Set a goal" },
  { key: "logged_checkin", label: "Logged a check-in" },
  { key: "on_a_plan", label: "On a plan now (paid or given)" },
]

const pct = (n: number, of: number) => (of ? `${Math.round((n / of) * 100)}%` : "–")

function Tiles({ items }: { items: { label: string; value: number }[] }) {
  return (
    <dl className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {items.map((s) => (
        <Card key={s.label}>
          <CardContent className="p-4">
            <dt className="text-sm text-muted-foreground">{s.label}</dt>
            <dd className="text-2xl font-bold text-primary">{s.value}</dd>
          </CardContent>
        </Card>
      ))}
    </dl>
  )
}

/** A labelled bar list: the number is always shown as text, the bar is decoration. */
function Bars({ rows, empty }: { rows: { label: string; n: number }[]; empty: string }) {
  if (rows.length === 0) return <p className="text-muted-foreground">{empty}</p>
  const max = Math.max(...rows.map((r) => r.n), 1)
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.label} className="text-sm">
          <span className="flex justify-between mb-1">
            <span>{r.label}</span>
            <span className="font-medium">{r.n}</span>
          </span>
          <span className="block h-2 rounded bg-muted" aria-hidden="true">
            <span className="block h-2 rounded bg-primary" style={{ width: `${(r.n / max) * 100}%` }} />
          </span>
        </li>
      ))}
    </ul>
  )
}

const byCount = (o: Record<string, number>) =>
  Object.entries(o)
    .map(([label, n]) => ({ label, n }))
    .sort((a, b) => b.n - a.n)

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ period?: string }> }) {
  await requireStaff("dashboard.read")
  const sp = await searchParams
  const period = PERIODS.find((p) => p.key === sp.period) ?? PERIODS[1]

  const { data, error } = await createServiceClient().rpc("admin_analytics", { p_days: period.days })
  const a = data as Analytics | null

  return (
    <AdminPage title="Analytics" intro="Counts from ANDA's own database. No names, emails or tracking tools.">
      <nav aria-label="Period" className="flex flex-wrap gap-2 border-b pb-2">
        {PERIODS.map((p) => (
          <Link
            key={p.key}
            href={`/admin/analytics?period=${p.key}`}
            aria-current={p.key === period.key ? "page" : undefined}
            className={`rounded-md px-3 py-1.5 text-sm ${p.key === period.key ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}
          >
            {p.label}
          </Link>
        ))}
      </nav>

      {error || !a ? (
        <p role="alert" className="text-destructive">
          Couldn&apos;t load the numbers. Check that migration 071 is applied.
        </p>
      ) : (
        <>
          <section aria-labelledby="signed-in-heading" className="space-y-3">
            <h2 id="signed-in-heading" className="text-xl font-semibold">People signing in</h2>
            <Tiles
              items={[
                { label: "Signed in today", value: a.signed_in.today },
                { label: "Signed in, last 7 days", value: a.signed_in.week },
                { label: "Signed in, last 30 days", value: a.signed_in.month },
                { label: `Came back (${period.label.toLowerCase()})`, value: a.signed_in.returned },
              ]}
            />
            <p className="text-sm text-muted-foreground">
              These count the last time each person signed in. Someone who stays signed in for weeks is counted on the day they signed in, so these
              numbers run low. &quot;Came back&quot; means they signed in a day or more after signing up.
            </p>
          </section>

          <section aria-labelledby="activity-heading" className="space-y-3">
            <h2 id="activity-heading" className="text-xl font-semibold">What people did ({period.label.toLowerCase()})</h2>
            <Tiles
              items={[
                { label: "Check-ins logged", value: a.activity.checkins },
                { label: "People who logged a check-in", value: a.activity.people_checking_in },
                { label: "Learners added", value: a.activity.learners_added },
                { label: "Community posts", value: a.activity.community_posts },
                { label: "Community replies", value: a.activity.community_replies },
                { label: "Questions for an expert", value: a.activity.expert_questions },
              ]}
            />
          </section>

          <Card>
            <CardHeader>
              <CardTitle>People who signed up in this period, and how far they got</CardTitle>
            </CardHeader>
            <CardContent>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-start text-muted-foreground">
                    <th scope="col" className="py-2 font-medium text-start">Step</th>
                    <th scope="col" className="py-2 font-medium text-end">People</th>
                    <th scope="col" className="py-2 font-medium text-end">Of sign-ups</th>
                    <th scope="col" className="py-2 font-medium text-end">Of previous step</th>
                  </tr>
                </thead>
                <tbody>
                  {COHORT_STEPS.map((step, i) => {
                    const n = a.cohort[step.key]
                    const prev = i ? a.cohort[COHORT_STEPS[i - 1].key] : n
                    return (
                      <tr key={step.key} className="border-t">
                        <th scope="row" className="py-2 font-normal text-start">{step.label}</th>
                        <td className="py-2 text-end font-medium">{n}</td>
                        <td className="py-2 text-end">{pct(n, a.cohort.signed_up)}</td>
                        <td className="py-2 text-end">{i ? pct(n, prev) : "–"}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              <p className="mt-3 text-sm text-muted-foreground">
                Each step counts people from this period&apos;s sign-ups who have done it at any time since. People who signed up recently have had
                less time, so short periods look worse than they are.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Sign-ups per week{period.days ? ` (${period.label.toLowerCase()})` : " (last 52 weeks)"}</CardTitle>
            </CardHeader>
            <CardContent>
              <Bars
                rows={a.signups.map((w) => ({
                  label: `Week of ${new Date(w.week).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`,
                  n: w.n,
                }))}
                empty="No sign-ups in this period."
              />
            </CardContent>
          </Card>

          <section aria-labelledby="who-heading" className="space-y-3">
            <h2 id="who-heading" className="text-xl font-semibold">Who uses ANDA (all accounts)</h2>
            <div className="grid md:grid-cols-3 gap-6">
              <Card>
                <CardHeader><CardTitle className="text-lg">Site language</CardTitle></CardHeader>
                <CardContent><Bars rows={byCount(a.by_language)} empty="No accounts yet." /></CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className="text-lg">Role chosen at sign-up</CardTitle></CardHeader>
                <CardContent><Bars rows={byCount(a.by_role)} empty="No accounts yet." /></CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className="text-lg">Learner&apos;s country</CardTitle></CardHeader>
                <CardContent>
                  <Bars rows={byCount(a.by_learner_country)} empty="No learners yet." />
                  <p className="mt-3 text-sm text-muted-foreground">Accounts with at least one learner in that country. ANDA does not record where an account holder lives.</p>
                </CardContent>
              </Card>
            </div>
          </section>
        </>
      )}
    </AdminPage>
  )
}
