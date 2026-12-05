"use client"

import { useState } from "react"
import { createClient } from "@/lib/supabase/client"

/**
 * A parent loads a whole plan file (made from the family's documents) for one
 * learner. The file is read in the browser and sent straight to the database
 * as the signed-in parent; the database refuses anyone else (scripts/075).
 */
export function ImoyePlanImport({ learnerId, learnerName }: { learnerId: string; learnerName: string }) {
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  async function load(file: File | undefined) {
    if (!file) return
    setBusy(true)
    setMsg(null)
    try {
      const plan = JSON.parse(await file.text())
      if (!plan || typeof plan !== "object" || !("imoye_plan" in plan)) throw new Error("This is not an ÌMÒYE plan file.")
      const { data, error } = await createClient().rpc("anda_for_imoye_import_plan", { p_learner: learnerId, p: plan })
      if (error) throw new Error(error.message)
      setMsg({ ok: true, text: `Loaded: ${data.targets_added} new targets and ${data.items_added} new plan items. Refresh the page to see them. Anything already there was left as it was.` })
    } catch (e) {
      setMsg({ ok: false, text: `Nothing was loaded. ${e instanceof SyntaxError ? "This is not an ÌMÒYE plan file." : (e as Error).message}` })
    }
    setBusy(false)
  }

  return (
    <div className="space-y-2">
      <label htmlFor="plan-file" className="block font-semibold">
        Load a plan file for {learnerName}
      </label>
      <input
        id="plan-file"
        type="file"
        accept="application/json,.json"
        disabled={busy}
        onChange={(e) => load(e.target.files?.[0])}
        className="block w-full rounded-md border p-2"
      />
      <p className="text-sm text-muted-foreground">
        Everyone on {learnerName}&apos;s team will be able to read it. Loading the same file twice adds nothing.
      </p>
      <p role="status" className={msg?.ok === false ? "font-semibold text-destructive" : "font-semibold"}>
        {busy ? "Loading…" : msg?.text}
      </p>
    </div>
  )
}
