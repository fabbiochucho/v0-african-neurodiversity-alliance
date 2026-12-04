import Link from "next/link"
import { redirect } from "next/navigation"
import { AdminPage, fieldClass } from "@/components/admin/admin-page"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { createServiceClient } from "@/lib/supabase/service"
import { requireStaff, staffForAction } from "@/lib/admin"
import { logAdminAction } from "@/lib/admin/audit"

export const dynamic = "force-dynamic"
export const metadata = { title: "Data requests | ANDA admin", robots: { index: false } }

const KINDS = {
  access: "See or get a copy of their data",
  correction: "Correct their data",
  erasure: "Delete their data",
  objection: "Object to or limit a use of their data",
  other: "Something else",
} as const
const DUE_DAYS = 30
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const DATE = /^\d{4}-\d{2}-\d{2}$/
const field = (f: FormData, k: string) => String(f.get(k) ?? "").trim()
const today = () => new Date().toISOString().slice(0, 10)
const addDays = (date: string, days: number) => new Date(new Date(`${date}T00:00:00Z`).getTime() + days * 86_400_000).toISOString().slice(0, 10)
const done = (message: string): never => redirect(`/admin/data-requests?msg=${encodeURIComponent(message)}`)

async function add(formData: FormData) {
  "use server"
  const staff = await staffForAction("privacy.requests")
  if (!staff) return
  const kind = field(formData, "kind")
  const email = field(formData, "email").toLowerCase()
  const received = field(formData, "received") || today()
  const due = field(formData, "due") || addDays(received, DUE_DAYS)
  if (!(kind in KINDS) || !email.includes("@") || !DATE.test(received) || !DATE.test(due) || due < received) {
    done("Check the request type, email address and dates.")
  }
  const { data, error } = await createServiceClient()
    .from("data_requests")
    .insert({ kind, requester_email: email, received_on: received, due_on: due, details: field(formData, "details").slice(0, 2000) || null, created_by: staff.email })
    .select("id")
    .single()
  if (error) done(error.message)
  // The log names the request, not the person: the email stays in the register.
  await logAdminAction(staff, "privacy.request_add", { type: "data_request", id: data!.id, after: { kind, received_on: received, due_on: due } })
  done("Request recorded.")
}

async function close(formData: FormData) {
  "use server"
  const staff = await staffForAction("privacy.requests")
  const id = field(formData, "id")
  const status = field(formData, "status")
  const outcome = field(formData, "outcome").slice(0, 2000)
  if (!staff || !UUID.test(id)) return
  if (!["done", "refused"].includes(status) || outcome.length < 3) done("Choose an outcome and say what was done.")
  const { data } = await createServiceClient()
    .from("data_requests")
    .update({ status, outcome, closed_by: staff.email, closed_at: new Date().toISOString() })
    .eq("id", id)
    .eq("status", "open")
    .select("kind")
    .maybeSingle()
  if (!data) done("Nothing changed.")
  await logAdminAction(staff, "privacy.request_close", { type: "data_request", id, before: { status: "open" }, after: { status, outcome } })
  done("Request closed.")
}

export default async function DataRequestsPage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  await requireStaff("privacy.requests")
  const sp = await searchParams
  const db = createServiceClient()
  const cols = "id, kind, requester_email, received_on, due_on, details, status, outcome, created_by, closed_by, closed_at"
  const [{ data: open, error }, { data: closed }] = await Promise.all([
    db.from("data_requests").select(cols).eq("status", "open").order("due_on"),
    db.from("data_requests").select(cols).neq("status", "open").order("closed_at", { ascending: false }).limit(50),
  ])
  const now = today()

  return (
    <AdminPage
      title="Data requests"
      intro="A register of requests from people to see, correct or delete their data, or to object to a use of it: when each came in, when it is due, and what was done."
      message={sp.msg}
    >
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Record a request</CardTitle>
          <CardDescription>
            Record it the day it arrives, however it arrived. The due date is set to {DUE_DAYS} days after it was received unless you enter one; ask
            the data protection officer if a different deadline applies.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={add} className="grid sm:grid-cols-2 gap-4 text-sm">
            <label htmlFor="dr-kind" className="space-y-1"><span className="block">What they asked for</span>
              <select id="dr-kind" name="kind" required className={`${fieldClass} w-full`}>
                {Object.entries(KINDS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
              </select>
            </label>
            <label htmlFor="dr-email" className="space-y-1"><span className="block">Their email address</span>
              <Input id="dr-email" name="email" type="email" required maxLength={200} autoComplete="off" />
            </label>
            <label htmlFor="dr-received" className="space-y-1"><span className="block">Received on</span>
              <Input id="dr-received" name="received" type="date" defaultValue={now} max={now} />
            </label>
            <label htmlFor="dr-due" className="space-y-1"><span className="block">Due on (empty = {DUE_DAYS} days after it was received)</span>
              <Input id="dr-due" name="due" type="date" />
            </label>
            <label htmlFor="dr-details" className="space-y-1 sm:col-span-2"><span className="block">Details (optional). Don&apos;t paste health or screening information here.</span>
              <Textarea id="dr-details" name="details" rows={2} maxLength={2000} />
            </label>
            <div><Button type="submit" size="sm">Record request</Button></div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-lg">Open ({open?.length ?? 0})</CardTitle></CardHeader>
        <CardContent>
          {error ? (
            <p role="alert" className="text-destructive">Couldn&apos;t load requests. Check that migration 071 is applied.</p>
          ) : !open?.length ? (
            <p className="text-sm text-muted-foreground">No open requests.</p>
          ) : (
            <ul className="divide-y text-sm">
              {open.map((r) => (
                <li key={r.id} className="py-4 space-y-2">
                  <p>
                    <span className="font-medium">{KINDS[r.kind as keyof typeof KINDS]}</span> · {r.requester_email}{" "}
                    <Link href={`/admin/users?q=${encodeURIComponent(r.requester_email)}`} className="text-primary underline">Find their account</Link>
                  </p>
                  <p className="text-muted-foreground">
                    Received {r.received_on} · due {r.due_on}
                    {r.due_on < now && <strong className="text-destructive"> · overdue</strong>} · recorded by {r.created_by}
                  </p>
                  {r.details && <p className="whitespace-pre-wrap break-words">{r.details}</p>}
                  <details>
                    <summary className="cursor-pointer text-primary">Close this request</summary>
                    <form action={close} className="mt-2 space-y-2">
                      <input type="hidden" name="id" value={r.id} />
                      <label htmlFor={`st-${r.id}`} className="block">Outcome</label>
                      <select id={`st-${r.id}`} name="status" className={fieldClass}>
                        <option value="done">Done</option>
                        <option value="refused">Refused (say why)</option>
                      </select>
                      <label htmlFor={`oc-${r.id}`} className="block">What was done, and when the person was told</label>
                      <Textarea id={`oc-${r.id}`} name="outcome" rows={2} required minLength={3} maxLength={2000} />
                      <Button type="submit" size="sm">Close request</Button>
                    </form>
                  </details>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-lg">Closed (latest 50)</CardTitle></CardHeader>
        <CardContent>
          {!closed?.length ? (
            <p className="text-sm text-muted-foreground">None yet.</p>
          ) : (
            <ul className="divide-y text-sm">
              {closed.map((r) => (
                <li key={r.id} className="py-3 space-y-1">
                  <p><span className="font-medium">{KINDS[r.kind as keyof typeof KINDS]}</span> · {r.requester_email} · {r.status}</p>
                  <p className="text-muted-foreground">
                    Received {r.received_on} · due {r.due_on} · closed {r.closed_at?.slice(0, 10)} by {r.closed_by}
                    {r.closed_at && r.closed_at.slice(0, 10) > r.due_on && " · closed late"}
                  </p>
                  <p className="whitespace-pre-wrap break-words">{r.outcome}</p>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </AdminPage>
  )
}
