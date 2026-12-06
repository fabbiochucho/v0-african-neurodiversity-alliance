import { describe, expect, it } from "vitest"
import { COUNTRIES, countryFromText, easter, eid, FLAGS, season } from "@/lib/season"

const msg = (day: string, country: string | null = "NG") => season(day, country)?.message ?? null

describe("celebration days", () => {
  it("finds Easter Sunday", () => {
    expect(easter(2026)).toBe("2026-04-05")
    expect(easter(2027)).toBe("2027-03-28")
  })

  it("greets on the shared days, with or without a country", () => {
    expect(season("2027-01-01", null)).toEqual({ key: "newyear", message: "season.newYear", vars: { year: 2027 } })
    expect(msg("2026-12-31", null)).toBe("season.newYearEve")
    expect(msg("2026-12-25", null)).toBe("season.christmas")
    expect(msg("2026-12-24")).toBe("season.christmasTomorrow")
    expect(season("2026-12-18", "NG")?.vars).toEqual({ n: 7 })
    expect(msg("2026-12-17")).toBeNull()
    expect(msg("2026-12-27")).toBe("season.holidays")
    expect(msg("2026-04-05", null)).toBe("season.easter")
    expect(msg("2026-04-06")).toBe("season.easterMonday")
  })

  it("keeps Christmas and Easter off where they fall on other dates", () => {
    expect(msg("2026-12-25", "ET")).toBeNull()
    expect(msg("2026-04-05", "EG")).toBeNull()
    expect(msg("2027-01-01", "ET")).toBe("season.newYear")
  })

  it("greets a country's own days only for that country", () => {
    expect(season("2026-10-01", "NG")).toEqual({ key: "national", message: "season.national", vars: { day: "Independence Day", country: "Nigeria" } })
    expect(msg("2026-10-01", "GH")).toBeNull()
    expect(msg("2026-10-01", null)).toBeNull()
    expect(season("2026-05-01", "KE")?.vars.day).toBe("Workers' Day")
    expect(msg("2026-05-01", "US")).toBeNull()
    expect(msg("2026-10-01", "XX")).toBeNull()
  })

  it("greets Eid by the Islamic calendar, where it is a public holiday", () => {
    // Eid al-Fitr and Eid al-Adha as kept in 2025 and 2026
    for (const day of ["2025-03-30", "2025-06-06", "2026-03-20", "2026-05-27"]) expect(eid(day)).toBe(true)
    expect(eid("2026-03-19")).toBe(false)
    expect(eid("2026-05-28")).toBe(false)
    expect(msg("2026-03-20", "NG")).toBe("season.eid")
    expect(msg("2026-05-27", "KE")).toBe("season.eid")
    expect(msg("2026-03-20", "ZA")).toBeNull()
    expect(msg("2026-03-20", null)).toBeNull()
  })

  it("reads a typed country, and has flag colours for every country", () => {
    expect(countryFromText(" nigeria ")).toBe("NG")
    expect(countryFromText("gh")).toBe("GH")
    expect(countryFromText("Atlantis")).toBeNull()
    expect(countryFromText(null)).toBeNull()
    expect(Object.keys(COUNTRIES).filter((c) => (FLAGS[c]?.length ?? 0) < 3)).toEqual([])
  })
})
