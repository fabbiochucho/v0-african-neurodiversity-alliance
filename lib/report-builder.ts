// Weekly summary, monthly report, quarterly IEP review and "What changed?"
// report (brief §21-23). Every finding says where it came from, and numbers
// are only shown where the goal's measurement rule supports them.

import { allGoals, sentenceDate, summarisePerson, type JourneyGoal, type JourneyInput } from "@/lib/journey"
import { progressStatus, type ProgressStatus } from "@/lib/progress-status"
import { t, type MessageKey } from "@/lib/i18n"

export type ReportKind = "weekly" | "monthly" | "quarterly" | "changes"
export type FindingSource = "assessment" | "observation" | "professional_input" | "ai_interpretation"

export const FINDING_SOURCE_LABELS: Record<FindingSource, string> = {
  assessment: "Assessment",
  observation: "Observation",
  professional_input: "Professional input",
  ai_interpretation: "AI interpretation",
}

export interface Finding {
  text: string
  source: FindingSource
}

export interface Report {
  kind: ReportKind
  title: string
  period: string
  sections: { heading: string; findings: Finding[] }[]
}

export const REPORT_TITLES: Record<ReportKind, string> = {
  weekly: "Weekly summary",
  monthly: "Monthly report",
  quarterly: "Quarterly IEP review",
  changes: "What changed?",
}

/** Section order used by the monthly report. */
export const MONTHLY_SECTIONS = [
  "Summary",
  "In their own words",
  "Goals and progress",
  "What changed",
  "Observations",
  "Professional input and assessments",
  "Next steps",
] as const

const DAY = 24 * 60 * 60 * 1000
const iso = (d: Date) => d.toISOString().slice(0, 10)

/**
 * Check-in ratings are a numeric measure only for goals measured by a
 * rating or a count (or older goals with no measurement recorded, which
 * were always tracked by the 1-5 check-in). Goals measured by observation
 * notes or work samples get words, not numbers.
 */
export function quantitativeSupported(goal: Pick<JourneyGoal, "measurement">): boolean {
  const m = goal.measurement?.toLowerCase() ?? ""
  return m === "" || /rating|count|how often|times|per week|per day|score/.test(m)
}

function logsBetween(g: JourneyGoal, from: string, to: string) {
  return (g.progress_logs ?? []).filter((l) => l.logged_date > from && l.logged_date <= to)
}

const fmt = (n: number) => n.toFixed(1)
// The progress word in the page's language; the English is the same as PROGRESS_STATUS_LABELS.
const statusWord = (s: ProgressStatus, lang: string) => t(`journey.status.${s}` as MessageKey, {}, lang)

function goalLine(g: JourneyGoal, asOf: Date, lang: string): Finding {
  const s = progressStatus(g.progress_logs ?? [], asOf)
  const numbers =
    quantitativeSupported(g) && s.recent !== null
      ? " " +
        (s.previous !== null
          ? t("gen.report.averageWas", { n: fmt(s.recent), was: fmt(s.previous) }, lang)
          : t("gen.report.average", { n: fmt(s.recent) }, lang))
      : ""
  return { text: t("gen.report.goalLine", { goal: g.goal_text, status: statusWord(s.status, lang), numbers }, lang), source: "observation" }
}

function recordFindings(input: JourneyInput, from: string, to: string, name: string, lang: string) {
  const inRange = (input.records ?? []).filter((r) => {
    const d = (r.record_date ?? r.created_at).slice(0, 10)
    return d > from && d <= to
  })
  const text = (r: (typeof inRange)[number]) =>
    `${r.title ?? r.record_type.replace(/_/g, " ")}${typeof r.fields?.summary === "string" ? `: ${r.fields.summary}` : ""}`
  const isVoice = (r: (typeof inRange)[number]) => r.record_type === "voice"
  return {
    voice: inRange.filter(isVoice).map(
      (r): Finding => ({
        text: t(
          "gen.report.voiceLine",
          { who: r.fields?.speaker === "learner" ? name : t("gen.report.family", {}, lang), words: String(r.fields?.summary ?? "") },
          lang,
        ),
        source: "observation",
      }),
    ),
    observations: inRange
      .filter((r) => (r.kind === "observation" || r.kind === "check_in") && !isVoice(r))
      .map((r): Finding => ({ text: text(r), source: "observation" })),
    professional: inRange
      .filter((r) => r.kind === "professional_input" || r.kind === "assessment")
      .map((r): Finding => ({ text: text(r), source: r.kind === "assessment" ? "assessment" : "professional_input" })),
  }
}

function changeLines(goals: JourneyGoal[], a: Date, b: Date, lang: string): Finding[] {
  return goals.map((g) => {
    const before = progressStatus(g.progress_logs ?? [], a)
    const after = progressStatus(g.progress_logs ?? [], b)
    if (quantitativeSupported(g) && before.recent !== null && after.recent !== null) {
      const delta = after.recent - before.recent
      const word = t(delta >= 0.5 ? "gen.report.higher" : delta <= -0.5 ? "gen.report.lower" : "gen.report.same", {}, lang)
      return {
        text: t("gen.report.changeNumbers", { goal: g.goal_text, before: fmt(before.recent), after: fmt(after.recent), word }, lang),
        source: "observation",
      }
    }
    return {
      text: t(
        "gen.report.changeWords",
        { goal: g.goal_text, before: statusWord(before.status, lang), after: statusWord(after.status, lang) },
        lang,
      ),
      source: "observation",
    }
  })
}

export function buildReport(
  kind: ReportKind,
  name: string,
  input: JourneyInput,
  { now = new Date(), from, to, lang = "en" }: { now?: Date; from?: string; to?: string; lang?: string } = {},
): Report {
  const goals = allGoals(input).filter((g) => g.status === "in_progress" || g.status === "achieved")
  const days = kind === "weekly" ? 7 : kind === "monthly" ? 30 : 90
  const end = kind === "changes" && to ? new Date(`${to}T23:59:59Z`) : now
  const startDate = kind === "changes" && from ? new Date(`${from}T00:00:00Z`) : new Date(end.getTime() - days * DAY)
  const start = iso(startDate)
  const stop = iso(end)
  const checkIns = goals.reduce((n, g) => n + logsBetween(g, start, stop).length, 0)
  const { voice, observations, professional } = recordFindings(input, start, stop, name, lang)
  const tr = (key: MessageKey, vars: Record<string, string | number> = {}) => t(key, vars, lang)
  const shown = { start: sentenceDate(start, lang), stop: sentenceDate(stop, lang) }
  const period = tr("gen.report.period", shown)
  const empty = (f: Finding[], text: string) => (f.length ? f : [{ text, source: "observation" as const }])

  if (kind === "changes") {
    return {
      kind,
      title: REPORT_TITLES.changes,
      period,
      sections: [
        { heading: tr("gen.report.compared", { name, ...shown }), findings: empty(changeLines(goals, startDate, end, lang), tr("gen.report.noGoalsToCompare")) },
        { heading: tr("gen.report.observationsBetween"), findings: empty([...voice, ...observations], tr("gen.report.noneRecorded")) },
        { heading: tr("gen.report.professionalBetween"), findings: empty(professional, tr("gen.report.noneRecorded")) },
      ],
    }
  }

  const summary = summarisePerson(input, { now: end, lang })
  const statusLines = goals.filter((g) => g.status === "in_progress").map((g) => goalLine(g, end, lang))
  const achieved = goals
    .filter((g) => g.status === "achieved" && g.updated_at.slice(0, 10) > start)
    .map((g): Finding => ({ text: tr("gen.achieved", { goal: g.goal_text }), source: "observation" }))

  const base = [
    {
      heading: tr("gen.report.summary"),
      findings: [
        {
          text: tr(checkIns === 1 ? "gen.report.summaryLine.one" : "gen.report.summaryLine.many", { headline: summary.headline, n: checkIns }),
          source: "observation" as const,
        },
      ],
    },
    { heading: tr("gen.report.goalsAndProgress"), findings: empty([...statusLines, ...achieved], tr("gen.report.noGoals")) },
  ]

  if (kind === "weekly") {
    return { kind, title: REPORT_TITLES.weekly, period, sections: [...base, { heading: tr("gen.report.observations"), findings: empty(observations, tr("gen.report.noneThisWeek")) }] }
  }

  const nextSteps = summary.nextSteps.map((s): Finding => ({ text: s.label, source: "observation" }))
  const [summarySection, ...restOfBase] = base
  const sections = [
    summarySection,
    {
      heading: tr("journey.voice"),
      findings: empty(voice, tr("gen.report.voiceEmpty", { name })),
    },
    ...restOfBase,
    { heading: tr("gen.report.whatChanged"), findings: empty(changeLines(goals.filter((g) => g.status === "in_progress"), startDate, end, lang), tr("gen.report.notEnough")) },
    { heading: tr("gen.report.observations"), findings: empty(observations, tr("gen.report.noneInPeriod")) },
    { heading: tr("gen.report.professional"), findings: empty(professional, tr("gen.report.noneAdded")) },
  ]

  if (kind === "quarterly") {
    const reviews = goals
      .filter((g) => g.status === "in_progress")
      .map((g): Finding => ({
        text: tr(g.review_date ? "gen.report.reviewBy" : "gen.report.review", {
          goal: g.goal_text,
          baseline: g.baseline ?? tr("journey.pack.notRecorded"),
          target: g.target ?? tr("journey.pack.notRecorded"),
          date: g.review_date ? sentenceDate(g.review_date, lang) : "",
        }),
        source: "observation",
      }))
    sections.splice(3, 0, { heading: tr("gen.report.reviewDates"), findings: empty(reviews, tr("gen.report.noGoals")) })
  }

  sections.push({ heading: tr("journey.nextSteps"), findings: empty(nextSteps, tr("journey.pack.keepGoing")) })
  return { kind, title: REPORT_TITLES[kind], period, sections }
}
