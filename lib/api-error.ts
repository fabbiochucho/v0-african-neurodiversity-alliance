import { NextResponse } from "next/server"
import type { SubscriptionTier } from "@/lib/types/iep"
import { te } from "@/lib/i18n/api-text"

// Supabase/Postgres error.message can include table/column/constraint names
// (e.g. "duplicate key value violates unique constraint \"ieps_pkey\""),
// which is fine to log server-side but shouldn't reach the client. Route
// handlers should log the real error and respond with this instead of
// forwarding error.message directly.
export function dbErrorResponse(error: { message: string }, status = 400) {
  console.error(error)
  return NextResponse.json({ error: "Something didn't save. Your information is still here. Try again." }, { status })
}

// The same answer in the visitor's site language, for routes people use in the browser.
// Machine-to-machine routes (federation) keep the English one above.
export async function dbErrorLocalized(error: { message: string }, status = 400) {
  console.error(error)
  return NextResponse.json({ error: await te("Something didn't save. Your information is still here. Try again.") }, { status })
}

// 402 returned when a feature needs a higher tier (see lib/entitlements.ts).
// The UI keys off code === "upgrade_required" to show an upgrade prompt.
export function upgradeRequiredResponse(message: string, requiredTier: SubscriptionTier) {
  return NextResponse.json({ error: message, code: "upgrade_required", required_tier: requiredTier }, { status: 402 })
}
