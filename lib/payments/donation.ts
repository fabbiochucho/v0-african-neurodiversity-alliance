// Checks shared by both donation routes. They take no sign-in, so the input
// is validated and the number of unfinished checkouts is capped.
import { z } from "zod"
import type { createServiceClient } from "@/lib/supabase/service"

export const donationSchema = z.object({
  amount: z.coerce.number().min(1).max(10_000),
  // The donate page only offers USD.
  currency: z.literal("USD").default("USD"),
  donorName: z.string().trim().max(100).optional(),
  donorEmail: z.string().trim().toLowerCase().email().max(254).optional(),
  tierName: z.string().trim().max(60).optional(),
})

export const MAX_PENDING_DONATIONS = 20
const WINDOW_MS = 10 * 60 * 1000

/**
 * True when too many donation checkouts were started and not finished in the
 * last 10 minutes: someone is filling the payments table or probing the provider.
 * ponytail: one site-wide cap, since ANDA keeps no IP addresses; per-visitor limits would need a firewall rule.
 */
export async function tooManyPendingDonations(service: ReturnType<typeof createServiceClient>): Promise<boolean> {
  const { count } = await service
    .from("payment_transactions")
    .select("id", { count: "exact", head: true })
    .eq("purpose", "donation")
    .eq("status", "pending")
    .gte("created_at", new Date(Date.now() - WINDOW_MS).toISOString())
  return (count ?? 0) >= MAX_PENDING_DONATIONS
}
