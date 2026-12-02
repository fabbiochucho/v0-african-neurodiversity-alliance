"use client"

import { Button } from "@/components/ui/button"
import { useT } from "@/components/language-provider"

export function PrintButton() {
  const tr = useT()
  return (
    <Button variant="outline" className="print:hidden" onClick={() => window.print()}>
      {tr("journey.print")}
    </Button>
  )
}
