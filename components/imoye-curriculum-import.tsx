"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { type Line, linesFrom, parseCsv } from "@/lib/imoye-curriculum-csv"

/**
 * A parent loads a curriculum for one learner from a spreadsheet saved as CSV.
 * The file is read in the browser and sent straight to the database as the
 * signed-in parent; the database refuses anyone else (scripts/079).
 */
export function ImoyeCurriculumImport({ learnerId, learnerName }: { learnerId: string; learnerName: string }) {
  const router = useRouter()
  const [name, setName] = useState("")
  const [year, setYear] = useState("")
  const [lines, setLines] = useState<Line[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  async function read(file: File | undefined) {
    setLines(null)
    setMsg(null)
    if (!file) return
    try {
      if (file.size > 2 * 1024 * 1024) throw new Error("That file is larger than 2 MB.")
      const found = linesFrom(parseCsv(await file.text()))
      if (!found.length) throw new Error("No line had both a subject and a topic.")
      if (found.length > 2000) throw new Error("That is more than 2,000 lines. Split it into smaller curricula.")
      setLines(found)
      if (!name) setName(file.name.replace(/\.[^.]+$/, ""))
    } catch (e) {
      setMsg({ ok: false, text: `Nothing was read. ${(e as Error).message}` })
    }
  }

  async function load() {
    if (!lines) return
    setBusy(true)
    setMsg(null)
    const { data, error } = await createClient().rpc("anda_for_imoye_import_curriculum", { p_learner: learnerId, p: { name, year_group: year, items: lines } })
    setBusy(false)
    if (error) return setMsg({ ok: false, text: `Nothing was loaded. ${error.message}` })
    setMsg({ ok: true, text: `Loaded ${data.items_added} lines.${data.chosen ? ` It is now the curriculum ${learnerName} follows.` : " To make it the one the team follows, a parent chooses it in the ÌMÒYE app, on the Learning tab."}` })
    setLines(null)
    router.refresh()
  }

  const subjects = lines ? [...new Set(lines.map((l) => l.subject))] : []
  return (
    <div className="space-y-3">
      <h3 className="font-semibold">Load a curriculum for {learnerName}</h3>
      <p className="text-sm text-muted-foreground">
        A spreadsheet saved as CSV. Its first line names the columns: <strong>Subject</strong> and <strong>Topic</strong>, and if you have
        them Week, Term, Code and Details. Week is the week of {learnerName}&apos;s programme, counted from 1. Load only what you are
        free to copy: a school&apos;s own scheme of work, or your own notes of it. Everyone on {learnerName}&apos;s team will be able to read it.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="block font-semibold">Name of the curriculum</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} className="block w-full rounded-md border p-2" />
        </label>
        <label className="block">
          <span className="block font-semibold">Year group (optional)</span>
          <input value={year} onChange={(e) => setYear(e.target.value)} maxLength={60} className="block w-full rounded-md border p-2" />
        </label>
      </div>
      <label htmlFor="curriculum-file" className="block font-semibold">
        The CSV file
      </label>
      <input id="curriculum-file" type="file" accept=".csv,text/csv" disabled={busy} onChange={(e) => read(e.target.files?.[0])} className="block w-full rounded-md border p-2" />
      {lines ? (
        <div className="space-y-2 rounded-md border p-3">
          <p className="font-semibold">
            {lines.length} lines found in {subjects.length} subject{subjects.length === 1 ? "" : "s"}: {subjects.slice(0, 8).join(", ")}
            {subjects.length > 8 ? " and more" : ""}
          </p>
          <ul className="list-disc pl-5 text-sm">
            {lines.slice(0, 5).map((l, i) => (
              <li key={i}>
                {l.subject}: {l.title}
                {l.week ? ` (week ${l.week})` : ""}
              </li>
            ))}
          </ul>
          <button type="button" onClick={load} disabled={busy || !name.trim()} className="rounded-md bg-primary px-4 py-2 font-semibold text-primary-foreground disabled:opacity-50">
            Load these {lines.length} lines
          </button>
          {!name.trim() ? <p className="text-sm">Give the curriculum a name first.</p> : null}
        </div>
      ) : null}
      <p role="status" className={msg?.ok === false ? "font-semibold text-destructive" : "font-semibold"}>
        {busy ? "Loading…" : msg?.text}
      </p>
    </div>
  )
}
