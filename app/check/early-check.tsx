"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { PrintButton } from "@/components/print-button"
import { useLang, useT } from "@/components/language-provider"
import { t, type MessageKey } from "@/lib/i18n"
import { screeningLang, screeningText } from "@/lib/i18n/screening-text"
import { useSpeech } from "@/lib/use-speech"
import { evaluate, MAX_MONTHS, MIN_MONTHS, questionsForAge, type Answer } from "@/lib/early-check"

// Everything stays in this page's memory: nothing is sent to ANDA or stored (children's data).
// Read aloud uses the phone's or computer's own voice (speechSynthesis): no download, no vendor.
// The questions, their notes, the answer buttons and area names stay in English
// (docs/TRANSLATIONS.md), marked lang="en"; the result text and the page around them are translated.

const ANSWERS: { value: Answer; label: string }[] = [
  { value: "yes", label: "Yes" },
  { value: "sometimes", label: "Sometimes" },
  { value: "no", label: "No" },
  { value: "unsure", label: "Not sure" },
]

const WHO: MessageKey[] = [
  "check.early.who.mother",
  "check.early.who.father",
  "check.early.who.grandparent",
  "check.early.who.relative",
  "check.early.who.nanny",
  "check.early.who.teacher",
  "check.early.who.other",
]

// evaluate() gives each reason in English; a reason without a matching key is shown as it is.
const REASONS: MessageKey[] = [
  "check.early.result.reason.lostSkills",
  "check.early.result.reason.words",
  "check.early.result.reason.phrases",
  "check.early.result.reason.nameShare",
]

const AGES = Array.from({ length: MAX_MONTHS - MIN_MONTHS + 1 }, (_, i) => MIN_MONTHS + i)

export function EarlyCheck() {
  const tr = useT()
  const [step, setStep] = useState<"intro" | "questions" | "result">("intro")
  const [months, setMonths] = useState<number | null>(null)
  const [who, setWho] = useState<MessageKey | "">("")
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<string, Answer>>({})
  const { supported, speak } = useSpeech()
  const lang = useLang()
  const sLang = screeningLang(lang)
  const st = (english: string) => screeningText(english, lang)
  const heading = useRef<HTMLHeadingElement>(null)

  const questions = months ? questionsForAge(months) : []
  const q = questions[index]
  const ageLabel = (m: number) =>
    m % 12 !== 0
      ? tr("check.early.months", { n: m })
      : m === 12
        ? tr("check.early.monthsOneYear", { n: m })
        : tr("check.early.monthsYears", { n: m, years: m / 12 })

  // Move focus to each new question or the result, for screen readers and keyboards.
  useEffect(() => heading.current?.focus(), [step, index])

  function answer(value: Answer) {
    setAnswers((a) => ({ ...a, [q.id]: value }))
    if (index + 1 < questions.length) setIndex(index + 1)
    else setStep("result")
  }

  if (step === "intro") {
    return (
      <div className="space-y-6">
        <h1 ref={heading} tabIndex={-1} className="text-4xl font-bold text-balance outline-none">
          {tr("check.early.title")}
        </h1>
        <p className="text-muted-foreground">{tr("check.early.intro")}</p>
        <ul className="list-disc ps-5 text-sm space-y-1">
          <li>{tr("check.early.notTest")}</li>
          <li>{tr("check.answersStay")}</li>
          <li>{tr("check.early.usualAnswer")}</li>
        </ul>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            if (months) {
              setIndex(0)
              setAnswers({})
              setStep("questions")
            }
          }}
        >
          <label className="block space-y-1">
            <span className="font-medium">{tr("check.early.ageQuestion")}</span>
            <select
              required
              value={months ?? ""}
              onChange={(e) => setMonths(e.target.value ? Number(e.target.value) : null)}
              className="w-full px-3 py-3 border rounded-lg bg-background text-base"
            >
              <option value="">{tr("check.early.chooseAge")}</option>
              {AGES.map((m) => (
                <option key={m} value={m}>
                  {ageLabel(m)}
                </option>
              ))}
            </select>
            <span className="text-xs text-muted-foreground">{tr("check.early.correctedAge")}</span>
          </label>
          <label className="block space-y-1">
            <span className="font-medium">{tr("check.early.whoQuestion")}</span>
            <select value={who} onChange={(e) => setWho(e.target.value as MessageKey | "")} className="w-full px-3 py-3 border rounded-lg bg-background text-base">
              <option value="">{tr("check.early.preferNot")}</option>
              {WHO.map((w) => (
                <option key={w} value={w}>
                  {tr(w)}
                </option>
              ))}
            </select>
          </label>
          <Button type="submit" size="lg" disabled={!months}>
            {tr("check.start")}
          </Button>
        </form>
        <p className="text-xs text-muted-foreground">{tr("check.early.about")}</p>
        <p className="text-sm">
          {tr("check.adultPrompt")}{" "}
          <Link href="/check/adult" className="text-primary underline">
            {tr("check.useAdult")}
          </Link>
          .
        </p>
      </div>
    )
  }

  if (step === "questions" && q) {
    return (
      <div className="space-y-6">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {tr("check.early.count", { n: index + 1, total: questions.length })}
        </p>
        <div className="h-2 rounded bg-secondary" aria-hidden="true">
          <div className="h-2 rounded bg-primary" style={{ width: `${(index / questions.length) * 100}%` }} />
        </div>
        <fieldset className="space-y-4">
          <legend>
            <h1 ref={heading} tabIndex={-1} lang={sLang} className="text-2xl font-semibold text-balance outline-none">
              {st(q.text)}
            </h1>
          </legend>
          {q.note && (
            <p lang={sLang} className="text-sm text-muted-foreground">
              {st(q.note)}
            </p>
          )}
          {supported && (
            <Button type="button" variant="outline" size="sm" onClick={() => speak(`${st(q.text)} ${q.note ? st(q.note) : ""}`, sLang)}>
              {tr("check.readAloud")}
            </Button>
          )}
          <div lang={sLang} className="grid grid-cols-2 gap-3">
            {ANSWERS.map((a) => (
              <Button
                key={a.value}
                type="button"
                size="lg"
                variant={answers[q.id] === a.value ? "default" : "outline"}
                aria-pressed={answers[q.id] === a.value}
                className="h-14 text-base"
                onClick={() => answer(a.value)}
              >
                {st(a.label)}
              </Button>
            ))}
          </div>
        </fieldset>
        {index > 0 && (
          <Button type="button" variant="ghost" onClick={() => setIndex(index - 1)}>
            {tr("check.back")}
          </Button>
        )}
      </div>
    )
  }

  const result = evaluate(months ?? MIN_MONTHS, answers)
  const reasonText = (r: string) => {
    const key = REASONS.find((k) => t(k) === r)
    return key ? tr(key) : r
  }
  const tone =
    result.level === "soon" ? "border-destructive/50 bg-destructive/5" : result.level === "check" ? "border-primary/40 bg-primary/5" : "border-secondary"

  return (
    <div className="space-y-6">
      <h1 ref={heading} tabIndex={-1} className="text-3xl font-bold outline-none">
        {tr("check.early.nextSteps")}
      </h1>
      <section className={`rounded-lg border-2 p-5 space-y-2 ${tone}`}>
        <h2 className="text-xl font-semibold">{tr(`check.early.result.${result.level}.title`)}</h2>
        <p>{tr(`check.early.result.${result.level}.body`)}</p>
        {result.reasons.length > 0 && (
          <ul className="list-disc ps-5">
            {result.reasons.map((r) => (
              <li key={r}>{reasonText(r)}</li>
            ))}
          </ul>
        )}
      </section>

      {result.hearingCheck && (
        <p className="rounded-lg border p-4 text-sm">
          <strong>{tr("check.early.hearingStrong")}</strong> {tr("check.early.hearingText")}
        </p>
      )}
      {result.motorCheck && (
        <p className="rounded-lg border p-4 text-sm">
          <strong>{tr("check.early.walkingStrong")}</strong> {tr("check.early.walkingText")}
        </p>
      )}

      <section className="space-y-2 text-sm">
        <h2 className="text-lg font-semibold">{tr("check.early.takeTitle")}</h2>
        <p>
          {tr("check.early.childAge", { age: months ? ageLabel(months) : "" })}
          {who && `. ${tr("check.early.answeredBy", { who: tr(who) })}`}.
        </p>
        {result.concerns.length > 0 && (
          <p>
            {tr("check.early.concernAreas")} <span lang={sLang}>{result.concerns.map(st).join(", ")}</span>.
          </p>
        )}
        {result.partly.length > 0 && (
          <p>
            {tr("check.early.sometimesAreas")} <span lang={sLang}>{result.partly.map(st).join(", ")}</span>.
          </p>
        )}
        {result.unsure.length > 0 && (
          <p>
            {tr("check.early.unsureAreas")} <span lang={sLang}>{result.unsure.map(st).join(", ")}</span>. {tr("check.early.unsureAdvice")}
          </p>
        )}
        <p>{tr("check.early.videos")}</p>
        <PrintButton />
      </section>

      <section className="space-y-2 text-sm print:hidden">
        <h2 className="text-lg font-semibold">{tr("check.early.whereTitle")}</h2>
        <ul className="list-disc ps-5 space-y-1">
          <li>{tr("check.early.whereStart")}</li>
          <li>
            <Link href="/directory" className="text-primary underline">
              {tr("nav.findSupport")}
            </Link>{" "}
            {tr("check.early.listsServices")}
          </li>
          <li>
            <Link href={`/ask?q=${encodeURIComponent("How do I get my child assessed or diagnosed?")}`} className="text-primary underline">
              {tr("check.early.howAssess")}
            </Link>{" "}
            {tr("check.early.and")}{" "}
            <Link href={`/ask?q=${encodeURIComponent("What are the early signs of autism in young children?")}`} className="text-primary underline">
              {tr("check.early.earlySigns")}
            </Link>
            {tr("check.early.fromAnswers")}
          </li>
          <li>
            {tr("check.early.cdcBefore")}{" "}
            <a href="https://www.cdc.gov/act-early/milestones/index.html" target="_blank" rel="noopener noreferrer" className="text-primary underline">
              {tr("check.early.cdcLink")}
            </a>
            .
          </li>
        </ul>
      </section>

      <p className="text-xs text-muted-foreground">{tr("check.early.disclaimer")}</p>
      <Button
        type="button"
        variant="outline"
        className="print:hidden"
        onClick={() => {
          setStep("intro")
          setAnswers({})
          setIndex(0)
        }}
      >
        {tr("check.startAgain")}
      </Button>
    </div>
  )
}
