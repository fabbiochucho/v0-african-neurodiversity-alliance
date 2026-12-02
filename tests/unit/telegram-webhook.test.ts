import { beforeEach, describe, expect, it, vi } from "vitest"
import { CRISIS_RESPONSE } from "@/lib/companion"
import { apiText } from "@/lib/i18n/api-text"
import { loadLanguage } from "@/lib/i18n"
import { HELP, LINK_FIRST } from "@/lib/telegram"

// A pretend Telegram chat: the real webhook route and the real message code run; only the
// database and the call out to Telegram are faked. There is no live bot to try this against yet.

type Row = Record<string, unknown> | null
const state: { link: Row; answers: unknown[]; questions: { status: string }[] } = { link: null, answers: [], questions: [] }

// Every query the route makes ends in maybeSingle() or is awaited directly.
function table(name: string) {
  const q: Record<string, unknown> = {}
  for (const m of ["select", "eq", "gt", "gte", "delete", "update", "upsert"]) q[m] = () => q
  q.maybeSingle = async () => ({ data: name === "telegram_links" ? state.link : null })
  q.then = (ok: (v: unknown) => unknown) => ok({ data: name === "expert_questions" ? state.questions : null, error: null })
  return q
}
vi.mock("@/lib/supabase/service", () => ({
  createServiceClient: () => ({ from: table, rpc: async () => ({ data: state.answers, error: null }) }),
}))
const queued = vi.fn(async (..._args: unknown[]) => ({ ok: true }))
vi.mock("@/lib/expert-queue", () => ({ queueExpertQuestion: (...a: unknown[]) => queued(...a) }))

const sent: { method: string; chat_id?: string; text?: string; reply_markup?: { inline_keyboard: { text: string }[][] } }[] = []

async function post(update: unknown, secret = "s3cret") {
  const { POST } = await import("@/app/api/telegram/webhook/route")
  return POST(new Request("https://anda.test/api/telegram/webhook", { method: "POST", headers: { "x-telegram-bot-api-secret-token": secret }, body: JSON.stringify(update) }))
}
const message = (text: string, language_code?: string, type = "private") => ({ message: { chat: { id: 42, type }, text, from: { language_code } } })
const button = (data: string, language_code?: string) => ({ callback_query: { id: "cb1", data, from: { language_code }, message: { chat: { id: 42, type: "private" } } } })
const texts = () => sent.filter((s) => s.method === "sendMessage").map((s) => s.text)

beforeEach(() => {
  process.env.TELEGRAM_WEBHOOK_SECRET = "s3cret"
  process.env.TELEGRAM_BOT_TOKEN = "123:test"
  state.link = null
  state.answers = []
  state.questions = []
  sent.length = 0
  queued.mockClear()
  vi.stubGlobal("fetch", async (url: string, init: { body: string }) => {
    sent.push({ method: url.split("/").pop()!, ...JSON.parse(init.body) })
    return new Response("{}")
  })
})

describe("Telegram webhook, with a pretend chat", () => {
  it("refuses a request without the right secret and sends nothing", async () => {
    expect((await post(message("/help"), "wrong")).status).toBe(403)
    expect(sent).toEqual([])
  })

  it("ignores group chats", async () => {
    expect((await post(message("/help", "en", "group"))).status).toBe(200)
    expect(sent).toEqual([])
  })

  it("answers /help in the language of the person's Telegram app, English when it isn't one of ours", async () => {
    await post(message("/help", "fr"))
    await post(message("/help", "sw-KE"))
    await post(message("/help", "de"))
    await loadLanguage("sw")
    expect(texts()).toEqual([apiText(HELP, "fr"), apiText(HELP, "sw"), HELP])
    expect(texts()[1]).not.toBe(HELP)
    expect(sent[0].chat_id).toBe("42")
  })

  it("sends the crisis message, translated with the English under it, before searching for answers", async () => {
    state.answers = [{ id: "a1", question: "q", answer: "a" }]
    await post(message("I want to kill myself", "yo"))
    expect(texts()).toHaveLength(1)
    expect(texts()[0]).toContain(CRISIS_RESPONSE)
    expect(texts()[0]!.startsWith(CRISIS_RESPONSE)).toBe(false)
  })

  it("tells an unlinked chat how to link, in their language, when no answer covers the question", async () => {
    await post(message("How can we make bedtime calmer?", "pt"))
    expect(texts()).toEqual([`${apiText("No reviewed answer covers this yet.", "pt")} ${apiText(LINK_FIRST, "pt")}`])
  })

  it("offers a linked chat the expert button, and sends the pending question when it is pressed", async () => {
    state.link = { user_id: "u1", pending_question: null }
    await post(message("How can we make bedtime calmer?", "ha"))
    await loadLanguage("ha")
    expect(sent.at(-1)!.reply_markup!.inline_keyboard[0][0].text).toBe(apiText("Send to an ANDA expert", "ha"))

    state.link = { user_id: "u1", pending_question: "How can we make bedtime calmer?" }
    await post(button("e", "ha"))
    expect(queued).toHaveBeenCalledWith("u1", "How can we make bedtime calmer?", "telegram")
    expect(texts().at(-1)).toBe(apiText("Sent. An ANDA expert will reply here, usually within a few working days.", "ha"))
  })

  it("counts a linked person's questions for /mine, and unlinks on /stop", async () => {
    state.link = { user_id: "u1" }
    state.questions = [{ status: "open" }, { status: "answered" }, { status: "answered" }]
    await post(message("/mine", "en"))
    expect(texts()[0]).toContain("1 waiting for an expert, 2 answered")
    await post(message("/stop", "ar"))
    await loadLanguage("ar")
    expect(texts()[1]).toBe(apiText("Unlinked. ANDA won't send anything more to this chat. You can still type questions to search the reviewed answers.", "ar"))
  })
})
