import { describe, expect, it } from "vitest"
import { linesFrom, parseCsv } from "@/lib/imoye-curriculum-csv"

describe("curriculum CSV", () => {
  it("reads quoted cells, commas and line breaks inside quotes", () => {
    expect(parseCsv('﻿Subject,Topic
Maths,"Count, to 20"

English,"Says ""hello""
clearly"
')).toEqual([
      ["Subject", "Topic"],
      ["Maths", "Count, to 20"],
      ["English", 'Says "hello"
clearly'],
    ])
  })
  it("finds columns by their heading, in any order, and leaves out lines with no subject or topic", () => {
    const lines = linesFrom([
      ["Week", "Objective", "Area", "Notes"],
      ["Week 3", "Count to 20", "Maths", "With objects"],
      ["", "No subject", "", ""],
      ["4", "", "English", ""],
    ])
    expect(lines).toEqual([{ subject: "Maths", title: "Count to 20", term: "", week: "3", code: "", body: "With objects" }])
  })
  it("refuses a file whose first line does not name Subject and Topic", () => {
    expect(() => linesFrom([["A", "B"], ["1", "2"]])).toThrow(/Subject/)
  })
})
