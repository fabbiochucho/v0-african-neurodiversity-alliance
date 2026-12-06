import { redirect } from "next/navigation"
import { AdminPage } from "@/components/admin/admin-page"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { createServiceClient } from "@/lib/supabase/service"
import { requireStaff, staffForAction } from "@/lib/admin"
import { logAdminAction } from "@/lib/admin/audit"
import { type Line, linesFrom, parseCsv } from "@/lib/imoye-curriculum-csv"

export const dynamic = "force-dynamic"
export const metadata = { title: "Curriculum library | ANDA admin", robots: { index: false } }

const back = (msg: string) => redirect(`/admin/curricula?msg=${encodeURIComponent(msg)}`)
const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim()

/** Staff publish a curriculum to the ÌMÒYE shared library (scripts/080). It holds no learner's data. */
async function publish(formData: FormData) {
  "use server"
  const staff = await staffForAction("content.publish")
  if (!staff) return
  const file = formData.get("file")
  if (!(file instanceof File) || file.size === 0) back("Choose the CSV file.")
  if ((file as File).size > 900 * 1024) back("That file is larger than 900 KB. Split it into smaller curricula.")
  let items: Line[] = []
  try {
    items = linesFrom(parseCsv(await (file as File).text()))
  } catch (e) {
    back(`Nothing was read. ${(e as Error).message}`)
  }
  const name = text(formData, "name")
  const { data, error } = await createServiceClient().rpc("anda_for_imoye_publish_library", {
    p: { name, year_group: text(formData, "year_group"), country: text(formData, "country"), source: text(formData, "source"), items },
    p_by: staff.email,
  })
  if (error) back(`Nothing was published. ${error.message}`)
  await logAdminAction(staff, "curricula.publish", { type: "imoye_library_curriculum", id: data?.id, after: { name, items_added: data?.items_added } })
  back(`Published "${name}" with ${data?.items_added} lines.`)
}

async function remove(formData: FormData) {
  "use server"
  const staff = await staffForAction("content.publish")
  const id = text(formData, "id")
  if (!staff || !id) return
  const { data, error } = await createServiceClient().from("imoye_library_curricula").delete().eq("id", id).select("name").maybeSingle()
  if (error || !data) back(error?.message ?? "That curriculum was already removed.")
  await logAdminAction(staff, "curricula.remove", { type: "imoye_library_curriculum", id, before: { name: data!.name } })
  back(`Removed "${data!.name}" from the library. Copies families already made are theirs and stay.`)
}

export default async function CurriculaPage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  await requireStaff("content.publish")
  const { msg } = await searchParams
  const db = createServiceClient()
  const [{ data: list, error }, { data: items }] = await Promise.all([
    db.from("imoye_library_curricula").select("id, name, year_group, country, source, published_by, created_at").order("name"),
    db.from("imoye_library_items").select("library_id"),
  ])
  const count = (id: string) => (items ?? []).filter((i) => i.library_id === id).length

  return (
    <AdminPage
      title="Curriculum library"
      message={msg}
      intro={
        <p>
          Curricula published here are offered to every family using ÌMÒYE. A parent copies one to their child in the app, on the Learning
          tab. Publish only what ANDA is free to share (a curriculum a ministry or school publishes openly, or ANDA&apos;s own), and say where
          it came from. Nothing here is about any one child.
        </p>
      }
    >
      {error ? <p className="font-semibold">The library is not set up yet. Run scripts/080 on the database first.</p> : null}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Publish a curriculum</CardTitle>
          <CardDescription>
            A spreadsheet saved as CSV, up to 900 KB. Its first line names the columns: Subject and Topic, and if you have them Week, Term,
            Code and Details. Week is the week of a child&apos;s programme, counted from 1.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={publish} className="grid gap-3 sm:grid-cols-2 text-sm">
            <label htmlFor="cl-name" className="space-y-1">
              <span className="block font-semibold">Name</span>
              <Input id="cl-name" name="name" required maxLength={120} />
            </label>
            <label htmlFor="cl-year" className="space-y-1">
              <span className="block font-semibold">Year group (optional)</span>
              <Input id="cl-year" name="year_group" maxLength={60} />
            </label>
            <label htmlFor="cl-country" className="space-y-1">
              <span className="block font-semibold">Country (optional)</span>
              <Input id="cl-country" name="country" maxLength={60} />
            </label>
            <label htmlFor="cl-source" className="space-y-1">
              <span className="block font-semibold">Where it came from, and why ANDA may share it</span>
              <Input id="cl-source" name="source" required maxLength={200} />
            </label>
            <label htmlFor="cl-file" className="space-y-1 sm:col-span-2">
              <span className="block font-semibold">The CSV file</span>
              <input id="cl-file" name="file" type="file" accept=".csv,text/csv" required className="block w-full rounded-md border p-2" />
            </label>
            <div>
              <Button type="submit">Publish to the library</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <section aria-labelledby="cl-list" className="space-y-3">
        <h2 id="cl-list" className="text-xl font-semibold">
          In the library ({(list ?? []).length})
        </h2>
        {(list ?? []).length === 0 ? <p>Nothing is published yet.</p> : null}
        <ul className="divide-y rounded-md border">
          {(list ?? []).map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm">
              <div>
                <p className="font-semibold">{c.name}</p>
                <p className="text-muted-foreground">
                  {[c.year_group, c.country, `${count(c.id)} lines`, `from: ${c.source}`, `published by ${c.published_by ?? "unknown"} on ${c.created_at.slice(0, 10)}`]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <form action={remove}>
                <input type="hidden" name="id" value={c.id} />
                <Button type="submit" size="sm" variant="outline" aria-label={`Remove ${c.name} from the library`}>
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
