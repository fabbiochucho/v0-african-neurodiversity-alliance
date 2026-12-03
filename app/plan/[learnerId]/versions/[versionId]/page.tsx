import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Navigation } from "@/components/navigation"
import { PLAN_SECTIONS } from "@/lib/iep-plan"

type Snapshot = {
  goals?: { id: string; goal_text: string; domain?: string | null; target?: string | null }[]
  items?: { id: string; section: string; content: string }[]
}

// One approved version of the plan, exactly as it stood when it was approved
// (scripts/045 saves a snapshot on every approval). Read-only; RLS limits it
// to people who may view this learner.
export default async function PlanVersionPage(props: { params: Promise<{ learnerId: string; versionId: string }> }) {
  const params = await props.params
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect(`/auth/login?redirectTo=/plan/${params.learnerId}/versions/${params.versionId}`)

  const { data: version } = await supabase
    .from("iep_plan_versions")
    .select("version, approved_at, snapshot, ieps!inner(learner_id)")
    .eq("id", params.versionId)
    .eq("ieps.learner_id", params.learnerId)
    .maybeSingle()
  if (!version) notFound()

  const snapshot = (version.snapshot ?? {}) as Snapshot
  const goals = snapshot.goals ?? []
  const items = snapshot.items ?? []

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main className="container mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <header className="space-y-2">
          <Link href={`/plan/${params.learnerId}`} className="text-sm text-primary hover:underline">
            Back to the plan
          </Link>
          <h1 className="text-3xl font-bold">Plan version {version.version}</h1>
          <p className="text-muted-foreground">
            Approved {new Date(version.approved_at).toLocaleDateString()}. This is the plan as it stood then; later
            changes are not shown here.
          </p>
        </header>

        <section aria-labelledby="version-goals" className="space-y-3">
          <h2 id="version-goals" className="text-2xl font-semibold">
            Goals
          </h2>
          {goals.length === 0 ? (
            <p className="text-sm text-muted-foreground">No goals in this version.</p>
          ) : (
            <ul className="list-disc space-y-2 pl-5">
              {goals.map((g) => (
                <li key={g.id}>
                  {g.goal_text}
                  {g.domain ? <span className="text-muted-foreground"> ({g.domain})</span> : null}
                  {g.target ? <span className="block text-sm text-muted-foreground">Target: {g.target}</span> : null}
                </li>
              ))}
            </ul>
          )}
        </section>

        {PLAN_SECTIONS.filter((s) => items.some((i) => i.section === s.key)).map((s) => (
          <section key={s.key} aria-labelledby={`version-${s.key}`} className="space-y-3">
            <h2 id={`version-${s.key}`} className="text-2xl font-semibold">
              {s.label}
            </h2>
            <ul className="list-disc space-y-2 pl-5">
              {items
                .filter((i) => i.section === s.key)
                .map((i) => (
                  <li key={i.id} className="whitespace-pre-wrap">
                    {i.content}
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </main>
    </div>
  )
}
