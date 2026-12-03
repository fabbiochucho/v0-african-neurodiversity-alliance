"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { DataKindBadge } from "@/components/data-kind-badge"
import { useLang, useT } from "@/components/language-provider"
import type { MessageKey } from "@/lib/i18n"
import { SUPPORT_PROFILE_FIELDS } from "@/lib/learner-records"
import { GOAL_FIELDS, PLAN_SECTIONS, PLAN_STEPS, stepIsKnown, type PlanFacts, type PlanStepKey } from "@/lib/iep-plan"
import type { LoadedPlan, PlanGoal, PlanItem } from "@/lib/plan-data"

const field = "w-full px-3 py-2 border rounded-lg bg-background"
type Tr = ReturnType<typeof useT>
// Label for a stored value (section, status); an unknown value is shown as it is.
function label(tr: Tr, prefix: string, value: string, fallback: string = value) {
  const key = `${prefix}.${value}`
  const text = tr(key as MessageKey)
  return text === key ? fallback : text
}
const isPending = (status: string) => status === "draft" || status === "suggested"

interface Ctx {
  plan: LoadedPlan
  busy: boolean
  act: (fn: () => Promise<unknown>, ok: string) => Promise<void>
  selected: Set<string>
  toggle: (id: string, on: boolean) => void
  next: () => void
}

async function call(url: string, method: string, body: object) {
  const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw Object.assign(new Error(data.error || ""), { data })
  return data
}

async function saveProfileField(plan: LoadedPlan, key: string, value: string, fallback: string) {
  const form = new FormData()
  form.set("record", "support_profile")
  form.set("learner_id", plan.learner.id)
  for (const f of SUPPORT_PROFILE_FIELDS) form.set(f.key, plan.profile?.[f.key] ?? "")
  form.set(key, value)
  const res = await fetch("/api/learner-records", { method: "POST", body: form })
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || fallback)
}

function SourceLabel({ source, status, edited }: { source: string; status: string; edited?: boolean }) {
  const tr = useT()
  const lang = useLang()
  if (source === "ai") {
    return (
      <span className="inline-flex items-center gap-1">
        <DataKindBadge kind="ai_interpretation" lang={lang} />
        {edited && <span className="text-xs text-muted-foreground">{tr("planflow.editedByPerson")}</span>}
      </span>
    )
  }
  return (
    <span className="rounded-full border px-2 py-0.5 text-xs">
      {tr(source === "template" ? "planflow.source.template" : status === "suggested" ? "planflow.source.suggested" : "planflow.source.person")}
    </span>
  )
}

function SelectBox({ id, ctx }: { id: string; ctx: Ctx }) {
  const tr = useT()
  return (
    <label className="ms-auto flex items-center gap-1">
      <input type="checkbox" checked={ctx.selected.has(id)} onChange={(e) => ctx.toggle(id, e.target.checked)} />
      {tr("planflow.select")}
    </label>
  )
}

function ProfileStep({ k, ctx }: { k: "strengths" | "difficulties" | "what_helps" | "school_context"; ctx: Ctx }) {
  const { plan, busy, act, next } = ctx
  const tr = useT()
  const lang = useLang()
  const known = plan.profile?.[k]
  const [editing, setEditing] = useState(!known)
  const [value, setValue] = useState(known ?? "")
  const nr = plan.neurafiki.map((r) => (typeof r.fields?.summary === "string" ? r.fields.summary : null)).filter(Boolean)

  return (
    <div className="space-y-3 text-sm">
      {known && !editing ? (
        <>
          <p className="text-muted-foreground">{tr("planflow.profile.known")}</p>
          <p className="whitespace-pre-line rounded-lg border p-3">{known}</p>
          <div className="flex gap-2">
            <Button size="sm" onClick={next}>
              {tr("planflow.profile.continue")}
            </Button>
            {plan.isOwner && (
              <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
                {tr("planflow.profile.change")}
              </Button>
            )}
          </div>
        </>
      ) : plan.isOwner ? (
        <>
          <p>{tr(`planflow.profileField.${k}.hint` as const)}</p>
          <textarea rows={4} maxLength={2000} value={value} onChange={(e) => setValue(e.target.value)} className={field} />
          <Button size="sm" disabled={busy || !value.trim()} onClick={() => act(() => saveProfileField(plan, k, value, tr("planflow.saveErrorShort")), tr("planflow.profile.saved"))}>
            {tr("planflow.save")}
          </Button>
        </>
      ) : (
        <p className="text-muted-foreground">{tr("planflow.profile.notRecorded")}</p>
      )}
      {(k === "strengths" || k === "difficulties") && nr.length > 0 && (
        <div className="rounded-lg border p-3 space-y-1">
          <DataKindBadge kind="assessment" lang={lang} />
          {nr.map((s, i) => (
            <p key={i} className="text-muted-foreground">
              {s}
            </p>
          ))}
        </div>
      )}
    </div>
  )
}

function GoalCard({ g, ctx }: { g: PlanGoal; ctx: Ctx }) {
  const { plan, busy, act } = ctx
  const tr = useT()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<Record<string, string>>(
    Object.fromEntries(GOAL_FIELDS.map((f) => [f.key, (g[f.key as keyof PlanGoal] as string | null) ?? ""])),
  )

  return (
    <div className="rounded-lg border p-3 space-y-2 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <SourceLabel source={g.source} status={g.approval_status} />
        {isPending(g.approval_status) && plan.can.approve && <SelectBox id={g.id} ctx={ctx} />}
      </div>
      <p className="font-semibold">{g.goal_text}</p>
      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1">
        {GOAL_FIELDS.slice(1).map((f) => (
          <div key={f.key}>
            <dt className="text-muted-foreground">{tr(`planflow.goalField.${f.key}` as const)}</dt>
            <dd>{(g[f.key as keyof PlanGoal] as string | null) || tr("planflow.notSet")}</dd>
          </div>
        ))}
      </dl>
      {plan.can.manage && (
        <>
          <Button size="sm" variant="ghost" onClick={() => setOpen(!open)}>
            {open ? tr("planflow.close") : tr("planflow.edit")}
          </Button>
          {open && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {GOAL_FIELDS.map((f) => (
                <label key={f.key} className="space-y-1">
                  <span className="font-medium">{tr(`planflow.goalField.${f.key}` as const)}</span>
                  <input
                    type={f.key === "review_date" ? "date" : "text"}
                    value={draft[f.key]}
                    onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
                    className={field}
                  />
                </label>
              ))}
              <Button
                size="sm"
                disabled={busy}
                onClick={() =>
                  act(() => call(`/api/iep/goals/${g.id}`, "PUT", Object.fromEntries(Object.entries(draft).map(([k, v]) => [k, v || null]))), tr("planflow.goal.saved"))
                }
              >
                {tr("planflow.goal.save")}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

function ItemRow({ item, ctx }: { item: PlanItem; ctx: Ctx }) {
  const { plan, busy, act } = ctx
  const tr = useT()
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(item.content)

  return (
    <li className="rounded-lg border p-3 text-sm space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium">{label(tr, "planflow.section", item.section)}</span>
        <SourceLabel source={item.source} status={item.status} edited={item.edited} />
        {isPending(item.status) && plan.can.approve && <SelectBox id={item.id} ctx={ctx} />}
      </div>
      {editing ? (
        <>
          <textarea value={value} onChange={(e) => setValue(e.target.value)} rows={3} className={field} />
          <Button
            size="sm"
            disabled={busy}
            onClick={() => act(() => call("/api/plan/items", "PATCH", { id: item.id, content: value, learner_id: plan.learner.id }), tr("planflow.item.updated"))}
          >
            {tr("planflow.save")}
          </Button>
        </>
      ) : (
        <p className="whitespace-pre-line">{item.content}</p>
      )}
      {isPending(item.status) && plan.can.manage && !editing && (
        <Button size="sm" variant="ghost" onClick={() => setEditing(true)}>
          {tr("planflow.edit")}
        </Button>
      )}
    </li>
  )
}

function AddContent({ ctx }: { ctx: Ctx }) {
  const { plan, busy, act } = ctx
  const tr = useT()
  const [kind, setKind] = useState<"goal" | "item">("goal")
  const [section, setSection] = useState<string>(PLAN_SECTIONS[0].key)
  const [values, setValues] = useState<Record<string, string>>({})
  if (!plan.iep || !(plan.can.manage || plan.can.suggest)) return null
  const iepId = plan.iep.id

  return (
    <details className="rounded-lg border p-3 text-sm">
      <summary className="cursor-pointer font-medium">{plan.can.manage ? tr("planflow.add.titleManage") : tr("planflow.add.titleSuggest")}</summary>
      <div className="mt-3 space-y-2">
        <select value={kind} onChange={(e) => setKind(e.target.value as "goal" | "item")} className={field} aria-label={tr("planflow.add.what")}>
          <option value="goal">{tr("planflow.add.optGoal")}</option>
          <option value="item">{tr("planflow.add.optItem")}</option>
        </select>
        {kind === "item" ? (
          <>
            <select value={section} onChange={(e) => setSection(e.target.value)} className={field} aria-label={tr("planflow.add.section")}>
              {PLAN_SECTIONS.map((s) => (
                <option key={s.key} value={s.key}>
                  {tr(`planflow.section.${s.key}` as const)}
                </option>
              ))}
            </select>
            <textarea
              rows={3}
              aria-label={tr("planflow.add.content")}
              value={values.content ?? ""}
              onChange={(e) => setValues({ ...values, content: e.target.value })}
              className={field}
            />
          </>
        ) : (
          GOAL_FIELDS.filter((f) => f.key !== "evidence").map((f) => (
            <label key={f.key} className="block space-y-1">
              <span>{tr(`planflow.goalField.${f.key}` as const)}</span>
              <input
                type={f.key === "review_date" ? "date" : "text"}
                value={values[f.key] ?? ""}
                onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
                className={field}
              />
            </label>
          ))
        )}
        <Button
          size="sm"
          disabled={busy}
          onClick={() =>
            act(
              () => call("/api/plan/items", "POST", { kind, iep_id: iepId, learner_id: plan.learner.id, section, ...values }),
              plan.can.manage ? tr("planflow.add.addedDraft") : tr("planflow.add.suggestionSent"),
            ).then(() => setValues({}))
          }
        >
          {tr("planflow.add.button")}
        </Button>
      </div>
    </details>
  )
}

export function PlanFlow({
  plan,
  facts,
  startAt,
  planLabel,
  disclaimer,
  ai,
}: {
  plan: LoadedPlan
  facts: PlanFacts
  startAt: PlanStepKey
  ai: { configured: boolean; entitled: boolean; consented: boolean }
  planLabel: string
  disclaimer: string
}) {
  const router = useRouter()
  const tr = useT()
  const [step, setStep] = useState<PlanStepKey>(startAt)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string; href?: string } | null>(null)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const index = PLAN_STEPS.findIndex((s) => s.key === step)
  const name = plan.learner.name.trim().split(/\s+/)[0]

  async function act(fn: () => Promise<unknown>, ok: string) {
    setBusy(true)
    setMessage(null)
    try {
      await fn()
      setMessage({ ok: true, text: ok })
      router.refresh()
    } catch (err) {
      const e = err as Error & { data?: { error?: string; consent_url?: string } }
      if (e.data?.error === "consent_required") {
        setMessage({ ok: false, text: tr("planflow.consentNeeded"), href: e.data.consent_url })
      } else setMessage({ ok: false, text: e.message || tr("planflow.saveError") })
    } finally {
      setBusy(false)
    }
  }

  const ctx: Ctx = {
    plan,
    busy,
    act,
    selected,
    toggle: (id, on) => {
      const nextSet = new Set(selected)
      if (on) nextSet.add(id)
      else nextSet.delete(id)
      setSelected(nextSet)
    },
    next: () => setStep(PLAN_STEPS[Math.min(index + 1, PLAN_STEPS.length - 1)].key),
  }

  const pendingGoals = plan.goals.filter((g) => isPending(g.approval_status))
  const pendingItems = plan.items.filter((i) => isPending(i.status))
  const approvedGoals = plan.goals.filter((g) => g.approval_status === "approved")
  const approvedItems = plan.items.filter((i) => i.status === "approved")

  function approve(reject: boolean) {
    if (!plan.iep) return
    const iepId = plan.iep.id
    act(
      () =>
        call("/api/plan/approve", "POST", {
          iep_id: iepId,
          learner_id: plan.learner.id,
          goal_ids: pendingGoals.filter((g) => selected.has(g.id)).map((g) => g.id),
          item_ids: pendingItems.filter((i) => selected.has(i.id)).map((i) => i.id),
          reject,
        }),
      reject ? tr("planflow.rejected") : tr("planflow.approved"),
    ).then(() => setSelected(new Set()))
  }

  const body: Record<PlanStepKey, React.ReactNode> = {
    about: (
      <div className="space-y-2 text-sm">
        <p>
          <strong>{plan.learner.name}</strong>
          {plan.learner.age != null ? `, ${plan.learner.age}` : ""}
          {plan.learner.country ? `, ${plan.learner.country}` : ""}
        </p>
        {!stepIsKnown("about", facts) && <p className="text-muted-foreground">{tr("planflow.about.missing")}</p>}
        <Link href={`/journey/${plan.learner.id}/profile`} className="text-primary hover:underline">
          {tr("planflow.about.profileLink")}
        </Link>
      </div>
    ),
    strengths: <ProfileStep k="strengths" ctx={ctx} />,
    difficulties: <ProfileStep k="difficulties" ctx={ctx} />,
    what_helps: <ProfileStep k="what_helps" ctx={ctx} />,
    current_goals:
      approvedGoals.length === 0 ? (
        <p className="text-sm text-muted-foreground">{tr("planflow.goals.none")}</p>
      ) : (
        <ul className="space-y-2 text-sm">
          {approvedGoals.map((g) => (
            <li key={g.id} className="rounded-lg border p-3">
              {g.goal_text} <span className="text-muted-foreground">({label(tr, "planflow.goalStatus", g.status, g.status.replace("_", " "))})</span>
            </li>
          ))}
        </ul>
      ),
    school_context: <ProfileStep k="school_context" ctx={ctx} />,
    support_team: (
      <div className="space-y-2 text-sm">
        {plan.team.length === 0 ? (
          <p className="text-muted-foreground">{tr("planflow.team.none", { name })}</p>
        ) : (
          <ul>
            {plan.team.map((m) => (
              <li key={m.id}>
                {m.invited_email} ({label(tr, "planflow.teamStatus", m.status)})
              </li>
            ))}
          </ul>
        )}
        <Link href={`/journey/${plan.learner.id}#team-heading`} className="text-primary hover:underline">
          {tr("planflow.team.manage")}
        </Link>
      </div>
    ),
    generate: (
      <div className="space-y-4 text-sm">
        {!plan.iep && plan.isOwner && (
          <Button disabled={busy} onClick={() => act(() => call(`/api/plan/${plan.learner.id}`, "POST", { action: "start" }), tr("planflow.gen.started"))}>
            {tr("planflow.gen.start", { name })}
          </Button>
        )}
        {plan.iep && plan.can.manage && (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => act(() => call(`/api/plan/${plan.learner.id}`, "POST", { mode: "template" }), tr("planflow.gen.templateAdded"))}
            >
              {tr("planflow.gen.template")}
            </Button>
            {ai.configured && ai.entitled && (
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => act(() => call(`/api/plan/${plan.learner.id}`, "POST", { mode: "ai" }), tr("planflow.gen.aiAdded"))}
              >
                {tr("planflow.gen.ai")}
              </Button>
            )}
          </div>
        )}
        <p className="text-muted-foreground">
          {tr("planflow.gen.note")}
          {ai.configured && !ai.entitled && " " + tr("planflow.gen.aiPro")}
          {ai.configured && ai.entitled && !ai.consented && " " + tr("planflow.gen.aiConsent")}
        </p>
      </div>
    ),
    review: (
      <div className="space-y-4">
        {pendingGoals.length === 0 && pendingItems.length === 0 ? (
          <p className="text-sm text-muted-foreground">{tr("planflow.review.none")}</p>
        ) : (
          <>
            {pendingGoals.map((g) => (
              <GoalCard key={g.id} g={g} ctx={ctx} />
            ))}
            <ul className="space-y-2">
              {pendingItems.map((i) => (
                <ItemRow key={i.id} item={i} ctx={ctx} />
              ))}
            </ul>
          </>
        )}
        <AddContent ctx={ctx} />
      </div>
    ),
    approve: plan.can.approve ? (
      <div className="space-y-3 text-sm">
        <p>
          {tr("planflow.approve.count", { selected: selected.size, waiting: pendingGoals.length + pendingItems.length })}
        </p>
        <div className="flex gap-2">
          <Button disabled={busy || selected.size === 0 || !plan.iep} onClick={() => approve(false)}>
            {tr("planflow.approve.selected")}
          </Button>
          <Button variant="outline" disabled={busy || selected.size === 0 || !plan.iep} onClick={() => approve(true)}>
            {tr("planflow.approve.reject")}
          </Button>
        </div>
      </div>
    ) : (
      <p className="text-sm text-muted-foreground">{tr("planflow.approve.noRights")}</p>
    ),
    track: (
      <div className="space-y-2 text-sm">
        <p>{tr("planflow.track.text", { name })}</p>
        <Link href={`/journey/${plan.learner.id}#working-on`} className="text-primary hover:underline">
          {tr("planflow.track.link")}
        </Link>
      </div>
    ),
    review_update: (
      <div className="space-y-3 text-sm">
        {plan.versions.length === 0 ? (
          <p className="text-muted-foreground">{tr("planflow.versions.none")}</p>
        ) : (
          <ul>
            {plan.versions.map((v) => (
              <li key={v.id}>
                <Link href={`/plan/${plan.learner.id}/versions/${v.id}`} className="text-primary hover:underline">
                  {tr("planflow.versions.row", { n: v.version, date: new Date(v.approved_at).toLocaleDateString() })}
                </Link>
              </li>
            ))}
          </ul>
        )}
        {approvedGoals.some((g) => g.review_date) && (
          <p>
            {tr("planflow.nextReview", {
              date:
                approvedGoals
                  .map((g) => g.review_date)
                  .filter(Boolean)
                  .sort()[0] ?? "",
            })}
          </p>
        )}
        <Button variant="outline" size="sm" onClick={() => setStep("review")}>
          {tr("planflow.startReview")}
        </Button>
      </div>
    ),
  }

  return (
    <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-[16rem_1fr] gap-8">
      <nav aria-label={tr("planflow.navLabel")}>
        <h1 className="text-2xl font-bold mb-4">
          {tr("plan.title", { name, plan: planLabel })}
        </h1>
        <p className="mb-4 text-xs text-muted-foreground">{disclaimer}</p>
        <ol className="space-y-1 text-sm">
          {PLAN_STEPS.map((s, i) => (
            <li key={s.key}>
              <button
                type="button"
                onClick={() => setStep(s.key)}
                aria-current={step === s.key ? "step" : undefined}
                className={`w-full text-start rounded-md px-2 py-1 ${step === s.key ? "bg-primary/10 font-semibold" : "hover:bg-accent"}`}
              >
                {i + 1}. {tr(`planflow.step.${s.key}` as const)}
                {stepIsKnown(s.key, facts) && <span className="text-muted-foreground"> · {tr("planflow.known")}</span>}
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <p className="text-sm text-muted-foreground">{tr("planflow.stepOf", { n: index + 1 })}</p>
            <CardTitle>{tr(`planflow.step.${PLAN_STEPS[index].key}` as const)}</CardTitle>
          </CardHeader>
          <CardContent>{body[step]}</CardContent>
        </Card>
        {message && (
          <p role={message.ok ? "status" : "alert"} className={`text-sm ${message.ok ? "text-primary" : "text-destructive"}`}>
            {message.text}{" "}
            {message.href && (
              <Link href={message.href} className="underline">
                {tr("planflow.reviewConsent")}
              </Link>
            )}
          </p>
        )}
        <div className="flex justify-between">
          <Button variant="outline" disabled={index === 0} onClick={() => setStep(PLAN_STEPS[index - 1].key)}>
            {tr("planflow.back")}
          </Button>
          <Button disabled={index === PLAN_STEPS.length - 1} onClick={ctx.next}>
            {tr("planflow.next")}
          </Button>
        </div>

        <section aria-labelledby="official-heading" className="space-y-3">
          <h2 id="official-heading" className="text-xl font-semibold">
            {tr("planflow.official.title")}
          </h2>
          {approvedItems.length === 0 && approvedGoals.length === 0 ? (
            <p className="text-sm text-muted-foreground">{tr("planflow.official.none")}</p>
          ) : (
            <>
              {approvedGoals.length > 0 && (
                <div className="text-sm">
                  <h3 className="font-medium">{tr("planflow.official.goals")}</h3>
                  <ul className="list-disc ps-5">
                    {approvedGoals.map((g) => (
                      <li key={g.id}>{g.goal_text}</li>
                    ))}
                  </ul>
                </div>
              )}
              {PLAN_SECTIONS.filter((s) => approvedItems.some((i) => i.section === s.key)).map((s) => (
                <div key={s.key} className="text-sm">
                  <h3 className="font-medium">{tr(`planflow.section.${s.key}` as const)}</h3>
                  <ul className="list-disc ps-5">
                    {approvedItems
                      .filter((i) => i.section === s.key)
                      .map((i) => (
                        <li key={i.id}>{i.content}</li>
                      ))}
                  </ul>
                </div>
              ))}
            </>
          )}
        </section>
      </div>
    </div>
  )
}
