import Link from "next/link"
import { AdminPage } from "@/components/admin/admin-page"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { createServiceClient } from "@/lib/supabase/service"
import { requireStaff } from "@/lib/admin"

export const dynamic = "force-dynamic"
export const metadata = { title: "Plans and revenue | ANDA admin", robots: { index: false } }

const SOON_DAYS = 14
const day = (iso: string | null) => iso?.slice(0, 10) ?? "–"
const AccountLink = ({ id }: { id: string }) => (
  <Link href={`/admin/users/${id}?tab=billing`} className="text-primary underline">
    Open account
  </Link>
)

// Plans are paid per period and never renew automatically, so the people whose plan
// is about to end are the ones to remind. Money is shown per currency, never added across.
export default async function PlansPage() {
  await requireStaff("billing.read")
  const db = createServiceClient()
  const now = new Date()
  const soon = new Date(now.getTime() + SOON_DAYS * 86_400_000).toISOString()

  const [{ data: revenue, error }, { data: grants }, { data: ending }] = await Promise.all([
    db.rpc("admin_revenue_by_month"),
    db.from("plan_grants").select("id, user_id, tier, reason, granted_by, created_at, expires_at").is("ended_at", null).order("created_at", { ascending: false }),
    db
      .from("subscriptions")
      .select("id, user_id, tier, renewal_date, payment_transactions(status)")
      .eq("status", "active")
      .in("tier", ["premium", "pro", "institutional"])
      .gt("renewal_date", now.toISOString())
      .lte("renewal_date", soon)
      .order("renewal_date"),
  ])

  const rows = (revenue ?? []) as { month: string; currency: string; kind: string; payments: number; paid: number; refunded: number }[]
  const current = (grants ?? []).filter((g) => !g.expires_at || g.expires_at > now.toISOString())
  // Only plans backed by a successful payment count, the same rule the database uses.
  const paidEnding = (ending ?? []).filter((s) => (s.payment_transactions ?? []).some((t) => t.status === "successful"))
  const grantsEnding = current.filter((g) => g.expires_at && g.expires_at <= soon)

  return (
    <AdminPage title="Plans and revenue" intro="Money received, plans given without a payment, and plans about to end.">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Ending in the next {SOON_DAYS} days</CardTitle>
          <CardDescription>A plan never renews by itself. These people lose their plan unless they pay again or you give them one.</CardDescription>
        </CardHeader>
        <CardContent>
          {paidEnding.length + grantsEnding.length === 0 ? (
            <p className="text-sm text-muted-foreground">No plans end in the next {SOON_DAYS} days.</p>
          ) : (
            <ul className="divide-y text-sm">
              {paidEnding.map((s) => (
                <li key={s.id} className="py-2 flex flex-wrap justify-between gap-2">
                  <span><span className="font-medium">{s.tier}</span> · paid · ends {day(s.renewal_date)}</span>
                  {s.user_id && <AccountLink id={s.user_id} />}
                </li>
              ))}
              {grantsEnding.map((g) => (
                <li key={g.id} className="py-2 flex flex-wrap justify-between gap-2">
                  <span><span className="font-medium">{g.tier}</span> · given by staff · ends {day(g.expires_at)}</span>
                  <AccountLink id={g.user_id} />
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Plans given by staff ({current.length} current)</CardTitle>
          <CardDescription>Given without a payment. Give or end one from the account&apos;s Billing tab.</CardDescription>
        </CardHeader>
        <CardContent>
          {current.length === 0 ? (
            <p className="text-sm text-muted-foreground">None.</p>
          ) : (
            <ul className="divide-y text-sm">
              {current.map((g) => (
                <li key={g.id} className="py-2 flex flex-wrap justify-between gap-2">
                  <span>
                    <span className="font-medium">{g.tier}</span> · {g.reason}
                    <span className="block text-muted-foreground">
                      given {day(g.created_at)} by {g.granted_by} · {g.expires_at ? `ends ${day(g.expires_at)}` : "no end date"}
                    </span>
                  </span>
                  <AccountLink id={g.user_id} />
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Money received per month (last 12 months)</CardTitle>
          <CardDescription>Successful payments only, by plan or donation and by currency. Refunds are shown beside the month the payment was made.</CardDescription>
        </CardHeader>
        <CardContent>
          {error ? (
            <p role="alert" className="text-destructive">Couldn&apos;t load the numbers. Check that migration 071 is applied.</p>
          ) : rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">No payments in the last 12 months.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-muted-foreground">
                    <th scope="col" className="py-2 font-medium text-start">Month</th>
                    <th scope="col" className="py-2 font-medium text-start">For</th>
                    <th scope="col" className="py-2 font-medium text-start">Currency</th>
                    <th scope="col" className="py-2 font-medium text-end">Payments</th>
                    <th scope="col" className="py-2 font-medium text-end">Paid</th>
                    <th scope="col" className="py-2 font-medium text-end">Refunded</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={`${r.month}-${r.kind}-${r.currency}`} className="border-t">
                      <td className="py-2">{new Date(r.month).toLocaleDateString("en-GB", { month: "short", year: "numeric" })}</td>
                      <td className="py-2 capitalize">{r.kind}</td>
                      <td className="py-2">{r.currency}</td>
                      <td className="py-2 text-end">{r.payments}</td>
                      <td className="py-2 text-end font-medium">{Number(r.paid).toFixed(2)}</td>
                      <td className="py-2 text-end">{Number(r.refunded) ? Number(r.refunded).toFixed(2) : "–"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </AdminPage>
  )
}
