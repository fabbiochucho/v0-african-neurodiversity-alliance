import { beforeAll, describe, expect, it, vi } from "vitest"
import { exportPKCS8, exportSPKI, generateKeyPair, SignJWT } from "jose"
import { summariseImoye } from "@/lib/imoye-summary"

describe("summariseImoye", () => {
  it("counts current reports and lists targets, per learner, with no report text", () => {
    const out = summariseImoye({
      learners: [{ id: "a", name: "A" }, { id: "b", name: "B" }],
      reports: [
        { id: "r1", learner_id: "a", report_date: "2026-12-01", attendance: "absent", supersedes: null },
        { id: "r2", learner_id: "a", report_date: "2026-12-01", attendance: "present", supersedes: "r1" }, // corrects r1
        { id: "r3", learner_id: "a", report_date: "2026-12-03", attendance: "late", supersedes: null },
        { id: "r4", learner_id: "b", report_date: "2026-12-02", attendance: "present", supersedes: null },
      ],
      targets: [
        { learner_id: "a", title: "Counts to 20", status: "active" },
        { learner_id: "a", title: "Reads a sentence", status: "mastered" },
        { learner_id: "a", title: "Asks for help", status: "paused" },
      ],
    })
    expect(out[0]).toEqual({
      name: "A",
      reports_30_days: 2,
      last_report: "2026-12-03",
      attendance: { present: 1, late: 1, left_early: 0, absent: 0 },
      working_on: ["Counts to 20"],
      mastered: ["Reads a sentence"],
      paused: 1,
    })
    expect(out[1]).toMatchObject({ name: "B", reports_30_days: 1, working_on: [], mastered: [] })
  })
})

// The route: only a NeuRafiki-signed token with the right scope, only for a
// linked pair, and only learners the linked ANDA user owns.
const state = { linked: true }
const asked: Record<string, unknown[][]> = {}
function table(name: string) {
  const rows: Record<string, unknown[]> = {
    learner_profiles: [{ id: "L1", name: "Own learner" }],
    imoye_learners: [{ learner_id: "L1" }],
    imoye_daily_reports: [{ id: "r1", learner_id: "L1", report_date: "2026-12-01", attendance: "present", supersedes: null }],
    imoye_targets: [{ learner_id: "L1", title: "Counts to 20", status: "active" }],
  }
  const q: Record<string, unknown> = {}
  for (const m of ["select", "eq", "in", "gte", "order"]) {
    q[m] = (...args: unknown[]) => {
      ;(asked[name] ??= []).push([m, ...args])
      return q
    }
  }
  q.maybeSingle = async () => ({ data: name === "linked_accounts" && state.linked ? { id: "link-1" } : null })
  q.then = (res: (v: unknown) => unknown) => Promise.resolve({ data: rows[name] ?? [] }).then(res)
  return q
}
vi.mock("@/lib/supabase/service", () => ({ createServiceClient: () => ({ from: table }) }))
vi.mock("@/lib/audit", () => ({ logAudit: async () => {} }))

let key: CryptoKey
beforeAll(async () => {
  const nr = await generateKeyPair("EdDSA", { extractable: true })
  const own = await generateKeyPair("EdDSA", { extractable: true })
  key = nr.privateKey as CryptoKey
  process.env.NEXT_PUBLIC_NEURAFIKI_APP_URL = "https://neurafiki.example"
  process.env.FEDERATION_NEURAFIKI_PUBLIC_KEY = (await exportSPKI(nr.publicKey)).replace(/\n/g, "\\n")
  process.env.FEDERATION_PRIVATE_KEY = (await exportPKCS8(own.privateKey)).replace(/\n/g, "\\n")
})
const token = (scope: string) =>
  new SignJWT({ requesting_user_id: "nr-user-1", target_remote_user_id: "anda-user-1", scope })
    .setProtectedHeader({ alg: "EdDSA" }).setIssuer("neurafiki").setIssuedAt().setExpirationTime("2m").sign(key)
const call = async (scope: string) => {
  const { GET } = await import("@/app/api/federation/imoye-summary/route")
  return GET(new Request("https://anda/api/federation/imoye-summary", { headers: { Authorization: `Bearer ${await token(scope)}` } }))
}

describe("GET /api/federation/imoye-summary", () => {
  it("gives a linked parent the summary of the learners they own", async () => {
    const res = await call("imoye_summary")
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.learners).toHaveLength(1)
    expect(body.learners[0]).toMatchObject({ name: "Own learner", reports_30_days: 1, working_on: ["Counts to 20"] })
    // Learners are looked up by owner, using the user the signed token names.
    expect(asked.learner_profiles).toContainEqual(["eq", "user_id", "anda-user-1"])
  })

  it("refuses another scope, and answers 404 when the accounts are not linked", async () => {
    expect((await call("entitlements")).status).toBe(401)
    state.linked = false
    expect((await call("imoye_summary")).status).toBe(404)
    state.linked = true
  })
})
