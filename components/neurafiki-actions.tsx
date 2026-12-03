import Link from "next/link"
import { neuRafikiLinks } from "@/lib/federation/contract"
import { t } from "@/lib/i18n"

/**
 * NeuRafiki inside ANDA (brief §14, §47). Deep links follow the cross-app
 * contract; nothing here grants anything in either product. Where a step
 * needs a plan the person doesn't have, the label says so and the page
 * shows an upgrade prompt.
 */
export function NeuRafikiActions({
  learnerId,
  goalTitle,
  nrUrl,
  linked,
  canReports,
  lang = "en",
}: {
  learnerId: string
  goalTitle?: string
  nrUrl: string | null
  linked: boolean
  canReports: boolean
  lang?: string
}) {
  const nr = nrUrl ? neuRafikiLinks(nrUrl) : null
  const item = "rounded-md border px-3 py-1.5 text-sm hover:bg-accent"

  return (
    <nav aria-label={t("journey.actions.label", {}, lang)} className="flex flex-wrap gap-2">
      {nr && linked ? (
        <a href={nr.checkIn(learnerId, goalTitle)} className={item}>
          {t("journey.actions.checkIn", {}, lang)}
        </a>
      ) : nr ? (
        <Link href="/settings/connections" className={item}>
          {t("journey.actions.connect", {}, lang)}
        </Link>
      ) : null}
      <Link href={`/plan/${learnerId}`} className={item}>
        {t("journey.actions.goals", {}, lang)}
      </Link>
      <Link href={`/journey/${learnerId}/report?kind=changes`} className={item}>
        {t("journey.whatChanged", {}, lang)}{!canReports && <span className="text-muted-foreground"> ({t("iep.tier.premium", {}, lang)})</span>}
      </Link>
      <Link href={`/journey/${learnerId}/review-pack`} className={item}>
        {t("journey.actions.review", {}, lang)}
      </Link>
      <a href={nr ? nr.assessment() : "/self-test"} className={item}>
        {t("journey.actions.assessment", {}, lang)}
      </a>
    </nav>
  )
}
