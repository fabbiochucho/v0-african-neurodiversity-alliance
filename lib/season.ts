// Which celebration a day is: New Year, Christmas, Easter, and a country's own
// days (independence, national, workers' ...). Worked out in the browser from
// the date and a two-letter country; nothing is stored or sent. The same idea as
// the IMOYE app's src/lib/season.ts, with the days listed here instead of fetched.
//
// ponytail: a fixed list of fixed-date days for the countries below. Eid is
// worked out from the Islamic calendar (see eid() below). No holiday feed: the
// free one (date.nager.at) lists Eid for Egypt only, checked 6 December 2026.

export const COUNTRIES: Record<string, string> = {
  NG: "Nigeria", GH: "Ghana", KE: "Kenya", ZA: "South Africa", UG: "Uganda", TZ: "Tanzania", RW: "Rwanda",
  CM: "Cameroon", SN: "Senegal", CI: "Ivory Coast", BJ: "Benin", TG: "Togo", SL: "Sierra Leone", LR: "Liberia",
  GM: "Gambia", ZM: "Zambia", ZW: "Zimbabwe", MW: "Malawi", ET: "Ethiopia", EG: "Egypt",
  GB: "United Kingdom", US: "United States", CA: "Canada",
}

/** A country as a person typed or chose it ("Nigeria", "nigeria ", "NG"), as a code from the list, or null. */
export function countryFromText(text: string | null | undefined): string | null {
  const t = (text ?? "").trim().toLowerCase()
  if (!t) return null
  return Object.keys(COUNTRIES).find((c) => c.toLowerCase() === t || COUNTRIES[c].toLowerCase() === t) ?? null
}

// A country's own days, as month-day. Names stay in English: they are proper names.
const WORKERS = "NG GH KE ZA UG TZ RW CM SN CI BJ TG GM ZM ZW MW ET EG".split(" ")
const OWN: Record<string, [string, string][]> = {
  NG: [["10-01", "Independence Day"], ["06-12", "Democracy Day"], ["05-27", "Children's Day"]],
  GH: [["03-06", "Independence Day"], ["07-01", "Republic Day"]],
  KE: [["06-01", "Madaraka Day"], ["10-20", "Mashujaa Day"], ["12-12", "Jamhuri Day"]],
  ZA: [["04-27", "Freedom Day"], ["06-16", "Youth Day"], ["08-09", "National Women's Day"], ["09-24", "Heritage Day"]],
  UG: [["10-09", "Independence Day"]],
  TZ: [["12-09", "Independence Day"], ["04-26", "Union Day"]],
  RW: [["07-01", "Independence Day"], ["07-04", "Liberation Day"]],
  CM: [["05-20", "National Day"], ["02-11", "Youth Day"]],
  SN: [["04-04", "Independence Day"]],
  CI: [["08-07", "Independence Day"]],
  BJ: [["08-01", "Independence Day"]],
  TG: [["04-27", "Independence Day"]],
  SL: [["04-27", "Independence Day"]],
  LR: [["07-26", "Independence Day"]],
  GM: [["02-18", "Independence Day"]],
  ZM: [["10-24", "Independence Day"], ["05-25", "Africa Freedom Day"]],
  ZW: [["04-18", "Independence Day"], ["05-25", "Africa Day"]],
  MW: [["07-06", "Independence Day"]],
  ET: [["03-02", "Adwa Victory Day"]],
  EG: [["07-23", "Revolution Day"], ["10-06", "Armed Forces Day"]],
  US: [["07-04", "Independence Day"]],
  CA: [["07-01", "Canada Day"]],
}
// Christmas and Easter fall on other dates there (7 January, and the Orthodox and Coptic Easter).
const OTHER_CALENDAR = ["ET", "EG"]

// Flag colours, in flag order. Used only on a country's own days, for the woven strip.
export const FLAGS: Record<string, string[]> = {
  NG: ["#008751", "#FFFFFF", "#008751"], GH: ["#CE1126", "#FCD116", "#006B3F"], KE: ["#000000", "#BB0000", "#006600"],
  ZA: ["#E03C31", "#007749", "#001489"], UG: ["#000000", "#FCDC04", "#D90000"], TZ: ["#1EB53A", "#FCD116", "#00A3DD"],
  RW: ["#00A1DE", "#FAD201", "#20603D"], CM: ["#007A5E", "#CE1126", "#FCD116"], SN: ["#00853F", "#FDEF42", "#E31B23"],
  CI: ["#F77F00", "#FFFFFF", "#009E60"], BJ: ["#008751", "#FCD116", "#E8112D"], TG: ["#006A4E", "#FFCE00", "#D21034"],
  SL: ["#1EB53A", "#FFFFFF", "#0072C6"], LR: ["#BF0A30", "#FFFFFF", "#002868"], GM: ["#CE1126", "#0C1C8C", "#3A7728"],
  ZM: ["#198A00", "#DE2010", "#EF7D00"], ZW: ["#006400", "#FFD200", "#D40000"], MW: ["#000000", "#CE1126", "#339E35"],
  ET: ["#078930", "#FCDD09", "#DA121A"], EG: ["#CE1126", "#FFFFFF", "#000000"], GB: ["#012169", "#FFFFFF", "#C8102E"],
  US: ["#B22234", "#FFFFFF", "#3C3B6E"], CA: ["#FF0000", "#FFFFFF", "#FF0000"],
}

export type SeasonKey = "newyear" | "christmas" | "easter" | "eid" | "national"
export type SeasonDay = {
  key: SeasonKey
  /** the message key of the greeting, and what goes in its {placeholders} */
  message: "season.newYear" | "season.newYearEve" | "season.christmas" | "season.christmasComing" | "season.christmasTomorrow" | "season.holidays" | "season.easter" | "season.easterMonday" | "season.eid" | "season.national"
  vars: Record<string, string | number>
}

/** Easter Sunday (Western churches) for a year, as YYYY-MM-DD. */
export function easter(year: number): string {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31), dayOfMonth = ((h + l - 7 * m + 114) % 31) + 1
  return `${year}-${String(month).padStart(2, "0")}-${String(dayOfMonth).padStart(2, "0")}`
}

// Where Eid is a public holiday.
const EID = "NG GH KE UG TZ RW CM SN CI BJ TG SL GM MW ET EG".split(" ")
const hijri = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { timeZone: "UTC", month: "numeric", day: "numeric" })

/**
 * Whether a day (YYYY-MM-DD) is Eid al-Fitr (1 Shawwal) or Eid al-Adha (10 Dhu al-Hijjah),
 * by the Umm al-Qura calendar that browsers and Node carry.
 * ponytail: the calculated date. Where the day waits for a local moon sighting it can
 * be kept one day later; an announced-dates source is the upgrade if that matters.
 */
export function eid(day: string): boolean {
  const parts = hijri.formatToParts(new Date(day + "T12:00:00Z"))
  const md = `${parts.find((p) => p.type === "month")?.value}-${parts.find((p) => p.type === "day")?.value}`
  return md === "10-1" || md === "12-10"
}

/**
 * The celebration for a day (YYYY-MM-DD), or null on an ordinary day.
 * `country` is a code from COUNTRIES, or null for someone who has not chosen one:
 * they get the days shared everywhere and no country's own days.
 */
export function season(day: string, country: string | null): SeasonDay | null {
  const year = Number(day.slice(0, 4)), md = day.slice(5)
  const make = (key: SeasonKey, message: SeasonDay["message"], vars: SeasonDay["vars"] = {}): SeasonDay => ({ key, message, vars })

  if (md === "01-01") return make("newyear", "season.newYear", { year })
  if (md === "12-31") return make("newyear", "season.newYearEve", { year })

  if (!country || !OTHER_CALENDAR.includes(country)) {
    if (md === "12-25") return make("christmas", "season.christmas")
    if (md === "12-24") return make("christmas", "season.christmasTomorrow")
    if (md >= "12-18" && md <= "12-23") return make("christmas", "season.christmasComing", { n: 25 - Number(md.slice(3)) })
    if (md >= "12-26" && md <= "12-30") return make("christmas", "season.holidays")
    const sunday = easter(year)
    if (day === sunday) return make("easter", "season.easter")
    if (day === new Date(Date.parse(sunday) + 86400000).toISOString().slice(0, 10)) return make("easter", "season.easterMonday")
  }

  if (!country || !COUNTRIES[country]) return null
  if (EID.includes(country) && eid(day)) return make("eid", "season.eid")
  const own = OWN[country]?.find(([d]) => d === md)?.[1] ?? (md === "05-01" && WORKERS.includes(country) ? "Workers' Day" : null)
  return own ? make("national", "season.national", { day: own, country: COUNTRIES[country] }) : null
}
