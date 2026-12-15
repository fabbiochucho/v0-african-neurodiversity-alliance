// Phase 3: input checks and caps on the open donation form, a complete data
// export, and mailing lists cleared when an account is deleted.
import { describe, expect, it } from "vitest"
import { donationSchema, MAX_PENDING_DONATIONS, tooManyPendingDonations } from "@/lib/payments/donation"
import { EXPORT_COLUMNS, PERSONAL_EXPORT_TABLES } from "@/lib/data-export"
import { deleteAccountData } from "@/lib/account-deletion"

describe("donationSchema", () => {
  it("accepts the amounts the donate page sends", () => {
    expect(donationSchema.parse({ amount: 25, currency: "USD", tierName: "Supporter" })).toMatchObject({ amount: 25, currency: "USD" })
    expect(donationSchema.parse({ amount: "5" }).amount).toBe(5)
  })

  it.each([
    { amount: 0 },
    { amount: -5 },
    { amount: 1e9 },
    { amount: "abc" },
    { amount: 25, currency: "NGN" },
    { amount: 25, donorEmail: "not-an-email" },
    { amount: 25, donorName: "x".repeat(101) },
    null,
  ])("rejects %j", (body) => {
    expect(donationSchema.safeParse(body).success).toBe(false)
  })
})

describe("tooManyPendingDonations", () => {
  const service = (count: number) => {
    const q = { select: () => q, eq: () => q, gte: async () => ({ count }) }
    return { from: () => q } as never
  }
  it("blocks once the cap of unfinished checkouts is reached", async () => {
    expect(await tooManyPendingDonations(service(MAX_PENDING_DONATIONS - 1))).toBe(false)
    expect(await tooManyPendingDonations(service(MAX_PENDING_DONATIONS))).toBe(true)
  })
})

describe("data export", () => {
  it("covers plan items and community posts and replies, with columns for each", () => {
    for (const t of ["plan_items", "community_posts", "community_replies"] as const) {
      expect(PERSONAL_EXPORT_TABLES).toContain(t)
      expect(EXPORT_COLUMNS[t].length).toBeGreaterThan(0)
    }
    expect(EXPORT_COLUMNS.goals).toContain("approval_status")
  })
})

describe("deleteAccountData", () => {
  it("removes the person from the newsletter and the digest", async () => {
    const deleted: string[] = []
    const service = {
      storage: { from: () => ({ list: async () => ({ data: [] }), remove: async () => ({}) }) },
      from: (table: string) => ({
        select: () => ({
          eq: async () => ({ data: [] }),
          // The file rows of learner_records (lib/account-deletion.ts).
          not: () => ({ like: async () => ({ data: [], error: null }), in: async () => ({ data: [], error: null }) }),
        }),
        delete: () => ({ eq: async (col: string, v: string) => (deleted.push(`${table}.${col}=${v}`), { error: null }) }),
      }),
      auth: {
        admin: {
          getUserById: async () => ({ data: { user: { email: "Ada@Example.org" } } }),
          deleteUser: async () => ({ error: null }),
        },
      },
    }
    await deleteAccountData(service as never, "u1")
    expect(deleted).toEqual(
      expect.arrayContaining([
        "newsletter_subscribers.user_id=u1",
        "newsletter_subscribers.email=ada@example.org",
        "digest_subscribers.email=ada@example.org",
      ]),
    )
  })
})
