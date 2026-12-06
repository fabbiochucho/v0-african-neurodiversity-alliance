import { describe, expect, it } from "vitest"
import { EID_COUNTRIES, eidCheck, expectedEids } from "@/lib/imoye-eid-check"

describe("Eid announcement check", () => {
  it("finds the next two Eids by the Umm al-Qura calendar", () => {
    expect(expectedEids("2026-12-06")).toEqual([
      { eid: "Eid al-Fitr", expected: "2027-03-09" },
      { eid: "Eid al-Adha", expected: "2027-05-16" },
    ])
    // On the day itself it still counts as the next one.
    expect(expectedEids("2027-03-09")[0]).toEqual({ eid: "Eid al-Fitr", expected: "2027-03-09" })
  })

  it("marks a country captured only when a day of that Eid is entered near the expected date", () => {
    const rows = eidCheck("2027-03-01", [
      { country: "NG", day: "2027-03-10", name: "Eid al-Fitr", announced_by: "Federal Ministry of Interior" }, // a day later than expected
      { country: "KE", day: "2027-03-09", name: "Idd-ul-Adha", announced_by: "Kenya Gazette" }, // the other Eid
      { country: "GH", day: "2026-03-20", name: "Eid al-Fitr", announced_by: "Ministry of the Interior" }, // last year's
    ])
    expect(rows).toHaveLength(EID_COUNTRIES.length * 2)
    const fitr = (c: string) => rows.find((r) => r.country === c && r.eid === "Eid al-Fitr")!
    expect(fitr("NG").captured?.day).toBe("2027-03-10")
    expect(fitr("NG").daysAway).toBe(8)
    expect(fitr("KE").captured).toBeNull()
    expect(fitr("GH").captured).toBeNull()
    expect(rows.find((r) => r.country === "NG" && r.eid === "Eid al-Adha")!.captured).toBeNull()
  })
})
