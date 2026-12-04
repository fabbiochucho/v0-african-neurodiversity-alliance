import { afterEach, describe, expect, it, vi } from "vitest"
import { deadTokens, PUSH_MESSAGE, sendPush } from "@/lib/imoye-push"

afterEach(() => vi.unstubAllGlobals())

describe("IMOYE phone notifications", () => {
  it("picks out the phones Expo says are gone", () => {
    expect(deadTokens(["a", "b", "c"], [{ status: "ok" }, { status: "error", details: { error: "DeviceNotRegistered" } }, { status: "error", details: { error: "MessageRateExceeded" } }])).toEqual(["b"])
  })

  it("sends only the fixed message, with no details", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ data: [{ status: "ok" }, { status: "error", details: { error: "DeviceNotRegistered" } }] })))
    vi.stubGlobal("fetch", fetchMock)
    expect(await sendPush(["ExponentPushToken[one]", "ExponentPushToken[two]"])).toEqual({ sent: 1, dead: ["ExponentPushToken[two]"] })
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe("https://exp.host/--/api/v2/push/send")
    expect(JSON.parse(init.body as string)).toEqual([
      { to: "ExponentPushToken[one]", ...PUSH_MESSAGE },
      { to: "ExponentPushToken[two]", ...PUSH_MESSAGE },
    ])
  })

  it("does not throw when Expo cannot be reached, and sends nothing for nobody", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("offline") }))
    expect(await sendPush(["ExponentPushToken[one]"])).toEqual({ sent: 0, dead: [] })
    expect(await sendPush([])).toEqual({ sent: 0, dead: [] })
  })
})
