// A quick check for staff: which countries have had their Eid announcement captured.
// The "expected" dates come from the Umm al-Qura calendar and are only a hint of when
// to look for the announcement. They are never shown to families: the real day follows
// the sighting of the moon and each government's own announcement, and can differ by a day.

/** Countries the IMOYE app offers where Eid is a public holiday (from general knowledge; add or remove as needed). */
export const EID_COUNTRIES: { code: string; name: string }[] = [
  { code: "NG", name: "Nigeria" }, { code: "GH", name: "Ghana" }, { code: "KE", name: "Kenya" }, { code: "UG", name: "Uganda" },
  { code: "TZ", name: "Tanzania" }, { code: "RW", name: "Rwanda" }, { code: "CM", name: "Cameroon" }, { code: "SN", name: "Senegal" },
  { code: "CI", name: "Ivory Coast" }, { code: "BJ", name: "Benin" }, { code: "TG", name: "Togo" }, { code: "SL", name: "Sierra Leone" },
  { code: "GM", name: "Gambia" }, { code: "MW", name: "Malawi" }, { code: "ET", name: "Ethiopia" }, { code: "EG", name: "Egypt" },
]
/** Every country the IMOYE app offers, for the form. */
export const APP_COUNTRIES: { code: string; name: string }[] = [
  ...EID_COUNTRIES,
  { code: "ZA", name: "South Africa" }, { code: "LR", name: "Liberia" }, { code: "ZM", name: "Zambia" }, { code: "ZW", name: "Zimbabwe" },
  { code: "GB", name: "United Kingdom" }, { code: "US", name: "United States" }, { code: "CA", name: "Canada" },
].sort((a, b) => a.name.localeCompare(b.name))

export type Declared = { country: string; day: string; name: string; announced_by: string }
export type EidRow = { country: string; name: string; eid: "Eid al-Fitr" | "Eid al-Adha"; expected: string; daysAway: number; captured: Declared | null }

const hijri = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { day: "numeric", month: "numeric", timeZone: "UTC" })
const iso = (d: Date) => d.toISOString().slice(0, 10)

/** The next Eid al-Fitr (1 Shawwal) and Eid al-Adha (10 Dhu al-Hijjah) on or after `today` (YYYY-MM-DD), by the Umm al-Qura calendar. */
export function expectedEids(today: string): { eid: EidRow["eid"]; expected: string }[] {
  const out: { eid: EidRow["eid"]; expected: string }[] = []
  for (let i = 0; i < 400 && out.length < 2; i++) {
    const d = new Date(Date.parse(today) + i * 86400000)
    const [month, day] = hijri.format(d).split("/").map(Number)
    const eid = month === 10 && day === 1 ? "Eid al-Fitr" : month === 12 && day === 10 ? "Eid al-Adha" : null
    if (eid && !out.some((o) => o.eid === eid)) out.push({ eid, expected: iso(d) })
  }
  return out
}

/** One row per country and Eid: captured when staff have entered a day of that name within four days of the expected date. */
export function eidCheck(today: string, declared: Declared[]): EidRow[] {
  const near = (a: string, b: string) => Math.abs(Date.parse(a) - Date.parse(b)) <= 4 * 86400000
  const word = { "Eid al-Fitr": /fitr|sallah/i, "Eid al-Adha": /adha|kabir|tabaski/i }
  return expectedEids(today).flatMap(({ eid, expected }) =>
    EID_COUNTRIES.map((c) => ({
      country: c.code,
      name: c.name,
      eid,
      expected,
      daysAway: Math.round((Date.parse(expected) - Date.parse(today)) / 86400000),
      captured: declared.find((d) => d.country === c.code && near(d.day, expected) && word[eid].test(d.name)) ?? null,
    })),
  )
}
