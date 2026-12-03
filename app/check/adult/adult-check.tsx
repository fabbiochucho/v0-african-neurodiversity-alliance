"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { PrintButton } from "@/components/print-button"
import { useLang, useT } from "@/components/language-provider"
import { useSpeech } from "@/lib/use-speech"
import { screeningLang, screeningText } from "@/lib/i18n/screening-text"
import { ADULT_QUESTIONS, evaluateAdult, FREQ_OPTIONS, type Freq } from "@/lib/adult-check"

// Everything stays in this page's memory: nothing is sent to ANDA or stored.
// The statements and the answer buttons stay in English (docs/TRANSLATIONS.md), marked lang="en";
// the area names, their text and the page around them are translated.

export function AdultCheck({ neuRafikiUrl }: { neuRafikiUrl: string | null }) {
  const tr = useT()
  const [step, setStep] = useState<"intro" | "questions" | "result">("intro")
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<string, Freq>>({})
  const { supported, speak } = useSpeech()
  const heading = useRef<HTMLHeadingElement>(null)
  const q = ADULT_QUESTIONS[index]
  const lang = useLang()
  const sLang = screeningLang(lang)
  const st = (english: string) => screeningText(english, lang)

  useEffect(() => heading.current?.focus(), [step, index])

  function answer(value: Freq) {
    setAnswers((a) => ({ ...a, [q.id]: value }))
    if (index + 1 < ADULT_QUESTIONS.length) setIndex(index + 1)
    else setStep("result")
  }

  if (step === "intro") {
    return (
      <div className="space-y-6">
        <h1 ref={heading} tabIndex={-1} className="text-4xl font-bold text-balance outline-none">
          {tr("check.adult.title")}
        </h1>
        <p className="text-muted-foreground">{tr("check.adult.intro", { n: ADULT_QUESTIONS.length })}</p>
        <ul className="list-disc ps-5 text-sm space-y-1">
          <li>{tr("check.adult.notDiagnosis")}</li>
          <li>{tr("check.answersStay")}</li>
          <li>{tr("check.adult.usualAnswer")}</li>
        </ul>
        <Button
          size="lg"
          onClick={() => {
            setIndex(0)
            setAnswers({})
            setStep("questions")
          }}
        >
          {tr("check.start")}
        </Button>
        <p className="text-sm">
          {tr("check.adult.childPrompt")}{" "}
          <Link href="/check" className="text-primary underline">
            {tr("check.useEarly")}
          </Link>
          .
        </p>
        <p className="text-xs text-muted-foreground">{tr("check.adult.about")}</p>
      </div>
    )
  }

  if (step === "questions" && q) {
    return (
      <div className="space-y-6">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {tr("check.adult.count", { n: index + 1, total: ADULT_QUESTIONS.length })}
          {q.childhood ? ` · ${tr("check.adult.childhood")}` : ""}
        </p>
        <div className="h-2 rounded bg-secondary" aria-hidden="true">
          <div className="h-2 rounded bg-primary" style={{ width: `${(index / ADULT_QUESTIONS.length) * 100}%` }} />
        </div>
        <fieldset className="space-y-4">
          <legend>
            <h1 ref={heading} tabIndex={-1} lang={sLang} className="text-2xl font-semibold text-balance outline-none">
              {st(q.text)}
            </h1>
          </legend>
          {supported && (
            <Button type="button" variant="outline" size="sm" onClick={() => speak(st(q.text), sLang)}>
              {tr("check.readAloud")}
            </Button>
          )}
          <div lang={sLang} className="grid gap-3">
            {FREQ_OPTIONS.map((o) => (
              <Button
                key={o.value}
                type="button"
                size="lg"
                variant={answers[q.id] === o.value ? "default" : "outline"}
                aria-pressed={answers[q.id] === o.value}
                className="h-12 text-base"
                onClick={() => answer(o.value)}
              >
                {st(o.label)}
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

  const result = evaluateAdult(answers)
  const areas = result.explore.filter((a) => a !== "wellbeing")

  return (
    <div className="space-y-6">
      <h1 ref={heading} tabIndex={-1} className="text-3xl font-bold outline-none">
        {tr("check.adult.resultTitle")}
      </h1>

      {result.wellbeing && (
        <section role="alert" className="rounded-lg border-2 border-destructive/40 bg-destructive/5 p-5 space-y-2 text-sm">
          <h2 className="text-lg font-semibold">{tr("check.adult.area.wellbeing.label")}</h2>
          <p>{tr("check.adult.area.wellbeing.explore")}</p>
          <p>
            {tr("check.adult.crisis")}{" "}
            <a href="https://findahelpline.com" target="_blank" rel="noopener noreferrer" className="text-primary underline">
              findahelpline.com
            </a>
            .
          </p>
        </section>
      )}

      {areas.length > 0 ? (
        <section className="space-y-4">
          <p>
            {tr("check.adult.exploreBefore")} <strong>{tr("check.adult.exploreStrong")}</strong>. {tr("check.adult.exploreAfter")}
          </p>
          {areas.map((a) => (
            <div key={a} className="rounded-lg border p-4 space-y-1">
              <h2 className="text-lg font-semibold">{tr(`check.adult.area.${a}.label`)}</h2>
              <p className="text-sm">{tr(`check.adult.area.${a}.explore`)}</p>
              <p className="text-xs text-muted-foreground">
                {tr("check.adult.answeredOften", { present: result.counts[a].present, asked: result.counts[a].asked })}
              </p>
            </div>
          ))}
        </section>
      ) : (
        <section className="rounded-lg border p-5 space-y-2">
          <h2 className="text-lg font-semibold">{tr("check.adult.noneTitle")}</h2>
          <p className="text-sm">{tr("check.adult.noneText")}</p>
        </section>
      )}

      <section className="space-y-2 text-sm">
        <h2 className="text-lg font-semibold">{tr("check.adult.assessTitle")}</h2>
        <ul className="list-disc ps-5 space-y-1">
          <li>{tr("check.adult.referral")}</li>
          <li>{tr("check.adult.bring")}</li>
          <li>{tr("check.adult.choice")}</li>
          <li>
            <Link href="/directory" className="text-primary underline">
              {tr("nav.findSupport")}
            </Link>{" "}
            {tr("check.adult.listsAnd")}{" "}
            <Link href={`/ask?q=${encodeURIComponent("Can adults be diagnosed with autism or ADHD?")}`} className="text-primary underline">
              {tr("check.adult.answerLink")}
            </Link>{" "}
            {tr("check.adult.explainsMore")}
          </li>
          {neuRafikiUrl && (
            <li>
              {tr("check.adult.longerBefore")}{" "}
              <a href={neuRafikiUrl} className="text-primary underline">
                {tr("check.adult.neuRafikiLink")}
              </a>
              .
            </li>
          )}
        </ul>
        <PrintButton />
      </section>

      <p className="text-xs text-muted-foreground">{tr("check.adult.disclaimer")}</p>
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
