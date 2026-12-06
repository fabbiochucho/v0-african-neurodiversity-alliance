// Reading a curriculum from a spreadsheet saved as CSV (used by components/imoye-curriculum-import.tsx).

export type Line = { subject: string; title: string; term: string; week: string; code: string; body: string }

/** A spreadsheet saved as CSV, as rows of cells. Handles quoted cells, commas and line breaks inside quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ""
  let quoted = false
  const t = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text
  for (let i = 0; i < t.length; i++) {
    const c = t[i]
    if (quoted) {
      if (c === '"' && t[i + 1] === '"') (cell += '"'), i++
      else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"') quoted = true
    else if (c === ",") row.push(cell), (cell = "")
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++
      row.push(cell), rows.push(row), (row = []), (cell = "")
    } else cell += c
  }
  row.push(cell), rows.push(row)
  return rows.filter((r) => r.some((x) => x.trim()))
}

// The heading line names the columns. Other words people use for the same column are accepted.
const COLUMNS: Record<keyof Line, string[]> = {
  subject: ["subject", "area", "learning area"],
  title: ["topic", "title", "objective", "content"],
  term: ["term"],
  week: ["week", "week number", "week no"],
  code: ["code", "ref", "reference"],
  body: ["details", "detail", "notes", "note", "description", "activities"],
}

export function linesFrom(rows: string[][]): Line[] {
  const head = (rows[0] ?? []).map((h) => h.trim().toLowerCase())
  const at = (k: keyof Line) => head.findIndex((h) => COLUMNS[k].includes(h))
  if (at("subject") < 0 || at("title") < 0) throw new Error('The first line must name the columns, with at least "Subject" and "Topic".')
  const cell = (r: string[], k: keyof Line) => (at(k) < 0 ? "" : (r[at(k)] ?? "").trim())
  return rows
    .slice(1)
    .map((r) => ({ subject: cell(r, "subject"), title: cell(r, "title"), term: cell(r, "term"), week: cell(r, "week").replace(/^week\s*/i, ""), code: cell(r, "code"), body: cell(r, "body") }))
    .filter((l) => l.subject && l.title)
}
