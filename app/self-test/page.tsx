"use client"

import { useState } from "react"
import { Navigation } from "@/components/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import Link from "next/link"
import { SCREENING_OPTIONS, SCREENING_QUESTIONS } from "@/lib/screening"
import { screeningLang, screeningText } from "@/lib/i18n/screening-text"
import { isFederationEnabled, getSiblingAppUrl } from "@/lib/federation/config"
import { useLang, useT } from "@/components/language-provider"
import { Brain, ArrowLeft, ArrowRight, CheckCircle, Shield, ExternalLink } from "lucide-react"

// This is a short, non-clinical teaser only. It is NOT a diagnostic
// instrument and does not classify risk. The real, rigorous multi-domain
// assessment lives on the sibling NeuRafiki app; when federation is
// configured (see lib/federation/config.ts) we send people there to take
// it. Otherwise we point them at this site's own support directory.
// Same question set as roster screening (lib/screening.ts), first-person wording.
const questions = SCREENING_QUESTIONS.map((q) => ({ id: q.id, domainLabel: q.domainLabel, text: q.selfText }))
const options = SCREENING_OPTIONS

export default function SelfTestPage() {
  const tr = useT()
  const lang = useLang()
  const sLang = screeningLang(lang)
  const st = (english: string) => screeningText(english, lang)
  const [view, setView] = useState<"intro" | "quiz" | "done">("intro")
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})

  const federationEnabled = isFederationEnabled()
  const siblingAppUrl = getSiblingAppUrl()

  const progress = ((currentQuestion + 1) / questions.length) * 100

  const startQuiz = () => {
    setCurrentQuestion(0)
    setAnswers({})
    setView("quiz")
  }

  const handleAnswer = (questionId: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }))
  }

  const nextQuestion = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion((prev) => prev + 1)
    } else {
      setView("done")
    }
  }

  // Intro view
  if (view === "intro") {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <main id="main-content">

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="max-w-3xl mx-auto">
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Brain className="h-8 w-8 text-primary" aria-hidden="true" />
              </div>
              <h1 className="text-3xl font-bold mb-2">{tr("selftest.title")}</h1>
              <p className="text-muted-foreground">
                {tr("selftest.intro", { n: questions.length })}
              </p>
              <p className="mt-3 text-sm">
                {tr("selftest.childPrompt")}{" "}
                <Link href="/check" className="text-primary underline">
                  {tr("check.useEarly")}
                </Link>
                . {tr("check.adultPrompt")}{" "}
                <Link href="/check/adult" className="text-primary underline">
                  {tr("check.useAdult")}
                </Link>
                .
              </p>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>{tr("selftest.beforeStart")}</CardTitle>
                <CardDescription>{tr("selftest.whatItIs")}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start gap-3 p-4 bg-muted/50 rounded-lg">
                  <Shield className="h-5 w-5 text-muted-foreground mt-0.5 flex-shrink-0" aria-hidden="true" />
                  <div className="text-sm text-muted-foreground">
                    <p className="font-medium mb-1 text-foreground">{tr("selftest.notDiagnosis")}</p>
                    <p>{tr("selftest.notDiagnosisText")}</p>
                  </div>
                </div>

                {federationEnabled && siblingAppUrl && (
                  <div className="flex items-start gap-3 p-4 bg-primary/10 border border-primary/30 rounded-lg">
                    <Brain className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" aria-hidden="true" />
                    <div className="text-sm">
                      <p className="font-medium mb-1 text-foreground">{tr("selftest.fullTitle")}</p>
                      <p className="text-muted-foreground">
                        {tr("selftest.fullText", { n: questions.length })}{" "}
                        <a
                          href={`${siblingAppUrl}/assessment/start`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-foreground underline underline-offset-2"
                        >
                          NeuRafiki
                          <ExternalLink className="inline h-3 w-3 ms-0.5 mb-0.5" aria-hidden="true" />
                        </a>
                        .
                      </p>
                    </div>
                  </div>
                )}

                <Button onClick={startQuiz} size="lg" className="w-full">
                  {tr("selftest.start")}
                  <ArrowRight className="rtl:rotate-180 ms-2 h-4 w-4" aria-hidden="true" />
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
        </main>
      </div>
    )
  }

  // Quiz view
  if (view === "quiz") {
    const question = questions[currentQuestion]

    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <main id="main-content">

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="max-w-3xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <Button variant="ghost" onClick={() => setView("intro")}>
                <ArrowLeft className="rtl:rotate-180 h-4 w-4 me-2" aria-hidden="true" />
                {tr("selftest.back")}
              </Button>
              <Badge variant="secondary" lang={sLang}>{st(question.domainLabel)}</Badge>
            </div>

            <div className="mb-8">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium">{tr("selftest.progress")}</span>
                <span className="text-sm text-muted-foreground">
                  {tr("selftest.count", { n: currentQuestion + 1, total: questions.length })}
                </span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>

            <Card className="mb-8">
              <CardHeader>
                <Badge variant="outline" className="mb-2 w-fit">
                  {tr("selftest.question", { n: currentQuestion + 1 })}
                </Badge>
                <CardTitle className="text-xl leading-relaxed" lang={sLang}>{st(question.text)}</CardTitle>
              </CardHeader>
              <CardContent>
                <RadioGroup
                  lang={sLang}
                  value={answers[question.id] || ""}
                  onValueChange={(value) => handleAnswer(question.id, value)}
                  className="space-y-3"
                >
                  {options.map((option) => (
                    <div key={option.value} className="flex items-center space-x-2">
                      <RadioGroupItem value={option.value} id={`${question.id}-${option.value}`} />
                      <Label htmlFor={`${question.id}-${option.value}`} className="flex-1 cursor-pointer">
                        {st(option.label)}
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              </CardContent>
            </Card>

            <div className="flex justify-between items-center">
              <Button
                variant="outline"
                onClick={() => setCurrentQuestion((prev) => prev - 1)}
                disabled={currentQuestion === 0}
              >
                <ArrowLeft className="rtl:rotate-180 me-2 h-4 w-4" aria-hidden="true" />
                {tr("selftest.previous")}
              </Button>

              <div className="text-sm text-muted-foreground">{tr("selftest.percent", { n: Math.round(progress) })}</div>

              <Button onClick={nextQuestion} disabled={!answers[question.id]}>
                {currentQuestion === questions.length - 1 ? tr("selftest.finish") : tr("selftest.next")}
                <ArrowRight className="rtl:rotate-180 ms-2 h-4 w-4" aria-hidden="true" />
              </Button>
            </div>

            <div className="mt-8 p-4 bg-muted/50 rounded-lg">
              <div className="flex items-start gap-3">
                <Shield className="h-5 w-5 text-muted-foreground mt-0.5 flex-shrink-0" aria-hidden="true" />
                <div className="text-sm text-muted-foreground">
                  <p className="font-medium mb-1">{tr("selftest.privacyTitle")}</p>
                  <p>{tr("selftest.privacyText")}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
        </main>
      </div>
    )
  }

  // Done view
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main id="main-content">

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="max-w-2xl mx-auto text-center">
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="h-8 w-8 text-primary" aria-hidden="true" />
          </div>
          <h1 className="text-3xl font-bold mb-2">{tr("selftest.thanks")}</h1>

          <Card className="mt-8 text-start">
            <CardContent className="pt-6 space-y-4">
              <p className="text-muted-foreground">{tr("selftest.doneText")}</p>

              {federationEnabled && siblingAppUrl ? (
                <div className="p-4 bg-primary/10 border border-primary/30 rounded-lg space-y-3">
                  <p className="font-medium">{tr("selftest.exploreFurther")}</p>
                  <p className="text-sm text-muted-foreground">{tr("selftest.neuRafikiText")}</p>
                  <Button asChild className="w-full">
                    <a href={`${siblingAppUrl}/assessment/start`} target="_blank" rel="noopener noreferrer">
                      {tr("selftest.neuRafikiAction")}
                      <ExternalLink className="ms-2 h-4 w-4" aria-hidden="true" />
                    </a>
                  </Button>
                </div>
              ) : (
                <div className="p-4 bg-muted/50 rounded-lg space-y-3">
                  <p className="font-medium">{tr("selftest.exploreFurther")}</p>
                  <p className="text-sm text-muted-foreground">{tr("selftest.supportText")}</p>
                  <Button asChild className="w-full">
                    <Link href="/directory">{tr("selftest.supportAction")}</Link>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="mt-6">
            <Button variant="outline" onClick={() => setView("intro")}>
              {tr("selftest.retake")}
            </Button>
          </div>
        </div>
      </div>
      </main>
    </div>
  )
}
