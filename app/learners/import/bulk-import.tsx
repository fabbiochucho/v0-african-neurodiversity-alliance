"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import type { BulkReport } from "@/lib/bulk-enrollment"
import { calmMessage } from "@/lib/calm"
import { useT } from "@/components/language-provider"

type Result = BulkReport & { inserted: number }

export function BulkImport({ remaining, limit }: { remaining: number; limit: number }) {
  const tr = useT()
  const [csv, setCsv] = useState<string | null>(null)
  const [fileName, setFileName] = useState("")
  const [result, setResult] = useState<Result | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(dryRun: boolean) {
    if (!csv) return
    setBusy(true)
    setError(null)
    try {
      const res = await fetch("/api/learners/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csv, dry_run: dryRun }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || tr("import.failed"))
      setResult(data)
    } catch (err) {
      setError(calmMessage(err, tr("state.saveFailed")))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5 text-sm">
      <ol className="list-decimal ps-5 space-y-1">
        <li>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a file download from an API route, not a page */}
          <a href="/api/learners/bulk" className="text-primary hover:underline">
            {tr("import.download")}
          </a>{" "}
          {tr("import.columns")}
        </li>
        <li>{tr("import.step2")}</li>
        <li>{tr("import.step3")}</li>
      </ol>
      <p className="text-muted-foreground">
        {tr(remaining === 1 ? "import.remainingOne" : "import.remainingMany", { n: remaining, limit })}
      </p>

      <input
        type="file"
        accept=".csv,text/csv"
        aria-label={tr("import.fileLabel")}
        onChange={async (e) => {
          const file = e.target.files?.[0]
          setResult(null)
          setCsv(file ? await file.text() : null)
          setFileName(file?.name ?? "")
        }}
      />

      <div className="flex gap-2">
        <Button variant="outline" disabled={!csv || busy} onClick={() => submit(true)}>
          {tr("import.check")}
        </Button>
        <Button disabled={!csv || busy || !result || result.inserted > 0 || result.valid.length === 0} onClick={() => submit(false)}>
          {result && result.inserted === 0
            ? tr(result.valid.length === 1 ? "import.importOne" : "import.importMany", { n: result.valid.length })
            : tr(result?.valid.length === 1 ? "import.importPlainOne" : "import.importPlainMany")}
        </Button>
      </div>

      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}

      {result && (
        <div role="status" className="space-y-3 rounded-lg border p-4">
          <p>
            {tr(result.valid.length === 1 ? "import.summaryOne" : "import.summaryMany", { valid: result.valid.length, errors: result.errors.length })
              .split("{file}")
              .map((part, i) => (
                <span key={i}>
                  {i > 0 && <strong>{fileName}</strong>}
                  {part}
                </span>
              ))}
            {result.inserted > 0 && ` ${tr(result.inserted === 1 ? "import.addedOne" : "import.addedMany", { n: result.inserted })}`}
          </p>
          {result.errors.length > 0 && (
            <table className="w-full">
              <thead>
                <tr className="text-start text-muted-foreground border-b">
                  <th scope="col" className="py-1 pe-4 font-medium">{tr("import.row")}</th>
                  <th scope="col" className="py-1 font-medium">{tr("import.problem")}</th>
                </tr>
              </thead>
              <tbody>
                {result.errors.map((e) => (
                  <tr key={e.row} className="border-b last:border-0">
                    <td className="py-1 pe-4">{e.row}</td>
                    <td className="py-1">{e.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  )
}
