import { NextResponse } from "next/server"
import { loadLanguage, pickLanguage } from "@/lib/i18n"
import { apiText, crisisText } from "@/lib/i18n/api-text"
import { timingSafeEqual } from "node:crypto"
import { createServiceClient } from "@/lib/supabase/service"
import { detectCrisis } from "@/lib/companion"
import { findReviewedAnswers, MAX_QUESTION_CHARS } from "@/lib/reviewed-answers"
import { queueExpertQuestion } from "@/lib/expert-queue"
import { answerMessage, EXPERT_BUTTON_LABEL, expertButton, HELP, LINK_FIRST, linkCodeHash, parseCommand, parseFeedback, sendTelegram, telegramApi } from "@/lib/telegram"

// POST /api/telegram/webhook  Telegram updates, checked against TELEGRAM_WEBHOOK_SECRET.
// No AI: replies are reviewed answers, the crisis reply, or (later) an expert's answer.

function secretMatches(given: string | null): boolean {
  const want = process.env.TELEGRAM_WEBHOOK_SECRET ?? ""
  if (!want || !given) return false
  const a = Buffer.from(given)
  const b = Buffer.from(want)
  return a.length === b.length && timingSafeEqual(a, b)
}

// A chat has no site language; Telegram tells us the language of the person's app.
// The bot's own sentences are translated (machine drafts); reviewed answers are sent as written.
async function speaker(languageCode?: string) {
  const lang = pickLanguage(null, languageCode, null)
  await loadLanguage(lang)
  return { lang, say: (english: string, vars?: Record<string, string | number>) => apiText(english, lang, vars) }
}

async function onMessage(chatId: string, text: string, languageCode?: string) {
  const { lang, say } = await speaker(languageCode)
  const db = createServiceClient()
  const cmd = parseCommand(text)
  const { data: link } = await db.from("telegram_links").select("user_id").eq("chat_id", chatId).maybeSingle()

  if (cmd.name === "start" && cmd.arg) {
    const { data: code } = await db
      .from("telegram_link_codes")
      .delete()
      .eq("code_hash", linkCodeHash(cmd.arg))
      .gt("expires_at", new Date().toISOString())
      .select("user_id")
      .maybeSingle()
    if (!code) return sendTelegram(chatId, say("That link has expired or was already used. On ANDA, open Your account and choose \"Link Telegram\" again."))
    await db.from("telegram_links").upsert({ chat_id: chatId, user_id: code.user_id, pending_question: null, linked_at: new Date().toISOString() })
    return sendTelegram(chatId, `${say("Linked to your ANDA account. Expert replies will come here too.")}\n\n${say(HELP)}`)
  }
  if (cmd.name === "start" || cmd.name === "help") return sendTelegram(chatId, say(HELP))
  if (cmd.name === "stop") {
    if (!link) return sendTelegram(chatId, say("This chat isn't linked to an ANDA account."))
    await db.from("telegram_links").delete().eq("chat_id", chatId)
    return sendTelegram(chatId, say("Unlinked. ANDA won't send anything more to this chat. You can still type questions to search the reviewed answers."))
  }
  if (cmd.name === "mine") {
    if (!link) return sendTelegram(chatId, say(LINK_FIRST))
    const { data: qs } = await db
      .from("expert_questions")
      .select("status")
      .eq("user_id", link.user_id)
      .gte("created_at", new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString())
    const open = (qs ?? []).filter((q) => q.status === "open").length
    const answered = (qs ?? []).filter((q) => q.status === "answered").length
    return sendTelegram(chatId, say("In the last 90 days: {open} waiting for an expert, {answered} answered. Read all replies on ANDA under Ask a question → Your questions.", { open, answered }))
  }

  // A question. The crisis screen comes before anything else.
  const question = cmd.arg.slice(0, MAX_QUESTION_CHARS)
  if (question.length < 3) return sendTelegram(chatId, say(HELP))
  if (detectCrisis(question)) return sendTelegram(chatId, crisisText(lang))
  const answers = await findReviewedAnswers(db, question, 2)
  for (const a of answers) {
    const m = answerMessage(a, say)
    await sendTelegram(chatId, m.text, m.buttons)
  }
  if (!link) {
    return sendTelegram(chatId, `${say(answers.length ? "Not what you needed?" : "No reviewed answer covers this yet.")} ${say(LINK_FIRST)}`)
  }
  await db.from("telegram_links").update({ pending_question: question }).eq("chat_id", chatId)
  return sendTelegram(chatId, say(answers.length ? "Not what you needed?" : "No reviewed answer covers this yet."), expertButton(say(EXPERT_BUTTON_LABEL)))
}

async function onButton(chatId: string, callbackId: string, data: string, languageCode?: string) {
  const { say } = await speaker(languageCode)
  await telegramApi("answerCallbackQuery", { callback_query_id: callbackId })
  const db = createServiceClient()
  const feedback = parseFeedback(data)
  if (feedback) {
    await db.rpc("rate_reviewed_answer", { answer_id: feedback.id, was_helpful: feedback.helpful })
    return sendTelegram(chatId, say("Thank you."))
  }
  if (data !== "e") return
  const { data: link } = await db.from("telegram_links").select("user_id, pending_question").eq("chat_id", chatId).maybeSingle()
  if (!link) return sendTelegram(chatId, say(LINK_FIRST))
  if (!link.pending_question) return sendTelegram(chatId, say("Type your question first, then press the button."))
  const result = await queueExpertQuestion(link.user_id, link.pending_question, "telegram")
  if (!result.ok) return sendTelegram(chatId, say(result.error))
  await db.from("telegram_links").update({ pending_question: null }).eq("chat_id", chatId)
  return sendTelegram(chatId, say("Sent. An ANDA expert will reply here, usually within a few working days."))
}

export async function POST(request: Request) {
  if (!secretMatches(request.headers.get("x-telegram-bot-api-secret-token"))) {
    return new NextResponse("Forbidden", { status: 403 })
  }
  try {
    const update = await request.json()
    const message = update?.message
    const callback = update?.callback_query
    // Private chats only: in a group, other members would see questions and answers.
    if (message?.chat?.type === "private" && typeof message.text === "string") {
      await onMessage(String(message.chat.id), message.text, message.from?.language_code)
    } else if (callback?.message?.chat?.type === "private") {
      await onButton(String(callback.message.chat.id), String(callback.id), String(callback.data ?? ""), callback.from?.language_code)
    }
  } catch {
    console.error("telegram update failed")
  }
  // Always 200 once the secret matches: otherwise Telegram retries the same update.
  return new NextResponse("ok")
}
