import type { DataKind } from "@/lib/learner-records"
import { t, type MessageKey } from "@/lib/i18n"

/** Says where a piece of information came from (brief §12, §23). Neutral styling, no colour coding. */
export function DataKindBadge({ kind, lang = "en" }: { kind: DataKind; lang?: string }) {
  const label = t(`journey.data.${kind}` as MessageKey, {}, lang)
  const description = t(`journey.data.${kind}Desc` as MessageKey, {}, lang)
  return (
    <span
      title={description}
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${
        kind === "ai_interpretation" ? "border-dashed" : ""
      }`}
    >
      {label}
      <span className="sr-only">: {description}</span>
    </span>
  )
}
