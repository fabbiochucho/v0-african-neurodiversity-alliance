import { redirect } from "next/navigation"
import { AdminPage } from "@/components/admin/admin-page"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { createServiceClient } from "@/lib/supabase/service"
import { requireStaff, staffForAction } from "@/lib/admin"
import { logAdminAction } from "@/lib/admin/audit"
import { APP_COUNTRIES, type Declared, eidCheck } from "@/lib/imoye-eid-check"

export const dynamic = "force-dynamic"
export const metadata = { title: "Eid and declared days | ANDA admin", robots: { index: false } }

const back = (msg: string) => redirect(`/admin/declared-days?msg=${encodeURIComponent(msg)}`)
const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim()
const countryName = (code: string) => APP_COUNTRIES.find((c) => c.code === code)?.name ?? code

/** Staff enter a day a government has declared (scripts/081). It holds no person's data. */
async function add(formData: FormData) {
  "use server"
  const staff = await staffForAction("content.publish")
  if (!staff) return
  const country = text(formData, "country")
  const day = text(formData, "day")
  const name = text(formData, "name")
  const announced_by = text(formData, "announced_by")
  const source_url = text(formData, "source_url")
  if (!APP_COUNTRIES.some((c) => c.code === country)) back("Choose the country.")
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) back("Choose the date.")
  if (!name) back("Give the day its name, such as Eid al-Fitr.")
  if (!announced_by) back("Say who announced it, such as the ministry or the Sultan's council.")
  if (source_url && !/^https:\/\//.test(source_url)) back("The link must start with https://")
  const { data, error } = await createServiceClient()
    .from("imoye_declared_days")
    .insert({ country, day, name, announced_by, source_url: source_url || null, entered_by: staff.email })
    .select("id")
    .single()
  if (error) back(error.code === "23505" ? "That day is already entered for that country." : `Nothing was saved. ${error.message}`)
  await logAdminAction(staff, "declared_days.add", { type: "imoye_declared_day", id: data?.id, after: { country, day, name, announced_by, source_url } })
  back(`Saved: ${name} in ${countryName(country)} on ${day}. Families there are greeted on that day.`)
}

async function remove(formData: FormData) {
  "use server"
  const staff = await staffForAction("content.publish")
  const id = text(formData, "id")
  if (!staff || !id) return
  const { data, error } = await createServiceClient().from("imoye_declared_days").delete().eq("id", id).select("country, day, name").maybeSingle()
  if (error || !data) back(error?.message ?? "That day was already removed.")
  await logAdminAction(staff, "declared_days.remove", { type: "imoye_declared_day", id, before: data! })
  back(`Removed ${data!.name} in ${countryName(data!.country)} on ${data!.day}.`)
}

export default async function DeclaredDaysPage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  await requireStaff("content.publish")
  const { msg } = await searchParams
  const today = new Date().toISOString().slice(0, 10)
  const { data, error } = await createServiceClient()
    .from("imoye_declared_days")
    .select("id, country, day, name, announced_by, source_url, entered_by, created_at")
    .order("day", { ascending: false })
    .limit(300)
  const list = data ?? []
  const check = eidCheck(today, list as Declared[])
  const waiting = check.filter((r) => !r.captured)
  const eids = [...new Set(check.map((r) => r.eid))]

  return (
    <AdminPage
      title="Eid and declared days"
      message={msg}
      intro={
        <p>
          Eid follows the sighting of the moon, and each government announces the day a day or two ahead. ÌMÒYE does not work the date
          out: it greets families on the day entered here. When a country&apos;s government or its recognised religious authority
          announces the day, enter it below and say who announced it. Nothing here is about any one person.
        </p>
      }
    >
      {error ? <p className="font-semibold">This list is not set up yet. Run scripts/081 on the database first.</p> : null}

      <section aria-labelledby="dd-check" className="space-y-3">
        <h2 id="dd-check" className="text-xl font-semibold">
          Quick check: is each announcement captured?
        </h2>
        <p className="text-sm text-muted-foreground">
          The expected dates are from a calculated calendar and are only a hint of when to look. The announced day can be a day earlier
          or later, and it can differ between countries. {waiting.length === 0 ? "Every country is captured." : `${waiting.length} still to capture.`}
        </p>
        {eids.map((eid) => {
          const rows = check.filter((r) => r.eid === eid)
          const first = rows[0]
          return (
            <div key={eid} className="overflow-x-auto rounded-md border">
              <table className="w-full text-sm">
                <caption className="p-3 text-left font-semibold">
                  {eid}: expected about {first.expected} ({first.daysAway === 0 ? "today" : `in ${first.daysAway} days`})
                  {first.daysAway <= 7 ? " — announcements are due now" : ""}
                </caption>
                <thead>
                  <tr className="border-t text-left">
                    <th scope="col" className="p-2">Country</th>
                    <th scope="col" className="p-2">Status</th>
                    <th scope="col" className="p-2">Announced day</th>
                    <th scope="col" className="p-2">Announced by</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.country} className="border-t">
                      <th scope="row" className="p-2 text-left font-normal">{r.name}</th>
                      <td className="p-2 font-semibold">{r.captured ? "✓ Captured" : r.daysAway <= 7 ? "! Not captured yet: check now" : "– Not announced yet"}</td>
                      <td className="p-2">{r.captured?.day ?? ""}</td>
                      <td className="p-2">{r.captured?.announced_by ?? ""}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        })}
      </section>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Enter an announced day</CardTitle>
          <CardDescription>
            Enter it only once the government, or the authority it recognises, has announced it. Use the name &quot;Eid al-Fitr&quot; or
            &quot;Eid al-Adha&quot; so the app shows its Eid greeting; any other declared public holiday can be entered by its own name.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={add} className="grid gap-3 text-sm sm:grid-cols-2">
            <label htmlFor="dd-country" className="space-y-1">
              <span className="block font-semibold">Country</span>
              <select id="dd-country" name="country" required defaultValue="" className="block h-10 w-full rounded-md border bg-background px-2">
                <option value="" disabled>Choose a country</option>
                {APP_COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>{c.name}</option>
                ))}
              </select>
            </label>
            <label htmlFor="dd-day" className="space-y-1">
              <span className="block font-semibold">The announced date</span>
              <Input id="dd-day" name="day" type="date" required />
            </label>
            <label htmlFor="dd-name" className="space-y-1">
              <span className="block font-semibold">Name of the day</span>
              <Input id="dd-name" name="name" required maxLength={80} list="dd-names" />
              <datalist id="dd-names">
                <option value="Eid al-Fitr" />
                <option value="Eid al-Adha" />
              </datalist>
            </label>
            <label htmlFor="dd-by" className="space-y-1">
              <span className="block font-semibold">Who announced it</span>
              <Input id="dd-by" name="announced_by" required maxLength={200} placeholder="For example: Federal Ministry of Interior" />
            </label>
            <label htmlFor="dd-url" className="space-y-1 sm:col-span-2">
              <span className="block font-semibold">Link to the announcement (optional)</span>
              <Input id="dd-url" name="source_url" type="url" maxLength={500} placeholder="https://" />
            </label>
            <div>
              <Button type="submit">Save the day</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <section aria-labelledby="dd-list" className="space-y-3">
        <h2 id="dd-list" className="text-xl font-semibold">
          Entered days ({list.length})
        </h2>
        {list.length === 0 ? <p>Nothing is entered yet.</p> : null}
        <ul className="divide-y rounded-md border">
          {list.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm">
              <div>
                <p className="font-semibold">
                  {d.day} · {countryName(d.country)} · {d.name}
                </p>
                <p className="text-muted-foreground">
                  Announced by {d.announced_by}
                  {d.source_url ? (
                    <>
                      {" · "}
                      <a href={d.source_url} className="underline" rel="noreferrer noopener" target="_blank">
                        the announcement (opens in a new tab)
                      </a>
                    </>
                  ) : null}
                  {` · entered by ${d.entered_by ?? "unknown"} on ${d.created_at.slice(0, 10)}`}
                </p>
              </div>
              <form action={remove}>
                <input type="hidden" name="id" value={d.id} />
                <Button type="submit" size="sm" variant="outline" aria-label={`Remove ${d.name} in ${countryName(d.country)} on ${d.day}`}>
                  Remove
                </Button>
              </form>
            </li>
          ))}
        </ul>
      </section>
    </AdminPage>
  )
}
