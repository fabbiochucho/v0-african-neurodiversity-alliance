"use client"

import { useEffect } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { useT } from "@/components/language-provider"

// Calm error state for any page (brief §55-56): no raw errors or codes.
export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  // Outside the language provider useT falls back to English; it never throws.
  const tr = useT()
  useEffect(() => {
    console.error("page error", error.digest ?? "")
  }, [error])

  return (
    <main id="main-content" className="min-h-[60vh] flex items-center justify-center px-4 bg-background">
      <div role="alert" className="max-w-md text-center space-y-4">
        <h1 className="text-2xl font-semibold">{tr("error.title")}</h1>
        <p className="text-muted-foreground">{tr("error.body")}</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button onClick={reset}>{tr("error.retry")}</Button>
          <Button asChild variant="outline">
            <Link href="/dashboard">{tr("common.goDashboard")}</Link>
          </Button>
        </div>
      </div>
    </main>
  )
}
