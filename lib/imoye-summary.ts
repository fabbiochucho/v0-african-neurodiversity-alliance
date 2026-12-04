// The short IMOYE summary a parent can see in NeuRafiki (through
// /api/federation/imoye-summary). Numbers and target titles only: no report
// text, no notes, no chats, no names of team members. The full record stays
// on ANDA at /imoye/records.

export type ImoyeSummaryInput = {
  learners: { id: string; name: string }[]
  /** Daily reports from the last 30 days. */
  reports: { id: string; learner_id: string; report_date: string; attendance: string; supersedes: string | null }[]
  targets: { learner_id: string; title: string; status: string }[]
}

export type ImoyeLearnerSummary = {
  name: string
  reports_30_days: number
  last_report: string | null
  attendance: { present: number; late: number; left_early: number; absent: number }
  working_on: string[]
  mastered: string[]
  paused: number
}

const MAX_TITLES = 20

export function summariseImoye(input: ImoyeSummaryInput): ImoyeLearnerSummary[] {
  // A corrected report is replaced by its correction, as everywhere else in IMOYE.
  const replaced = new Set(input.reports.map((r) => r.supersedes).filter(Boolean))
  const current = input.reports.filter((r) => !replaced.has(r.id))
  return input.learners.map((l) => {
    const reports = current.filter((r) => r.learner_id === l.id)
    const targets = input.targets.filter((t) => t.learner_id === l.id)
    const count = (a: string) => reports.filter((r) => r.attendance === a).length
    const titles = (status: string) => targets.filter((t) => t.status === status).map((t) => t.title).slice(0, MAX_TITLES)
    return {
      name: l.name,
      reports_30_days: reports.length,
      last_report: reports.map((r) => r.report_date).sort().at(-1) ?? null,
      attendance: { present: count("present"), late: count("late"), left_early: count("left_early"), absent: count("absent") },
      working_on: titles("active"),
      mastered: titles("mastered"),
      paused: targets.filter((t) => t.status === "paused").length,
    }
  })
}
