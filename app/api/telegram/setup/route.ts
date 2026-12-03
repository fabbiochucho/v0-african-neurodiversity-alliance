import { NextResponse } from "next/server"
import { staffForApi } from "@/lib/admin"
import { logAdminAction } from "@/lib/admin/audit"
import { appUrl } from "@/lib/app-url"
import { telegramApi } from "@/lib/telegram"
import { loadLanguage, SITE_LANGUAGES, t } from "@/lib/i18n"

const commands = (lang: string) => [
  { command: "mine", description: t("tg.cmd.mine", {}, lang) },
  { command: "help", description: t("tg.cmd.help", {}, lang) },
  { command: "stop", description: t("tg.cmd.stop", {}, lang) },
]

// GET /api/telegram/setup  What Telegram says about the bot and its webhook: use it after the
// POST below, and again after sending the bot a message, to see that updates arrive without errors.
export async function GET() {
  const staff = await staffForApi("features.edit")
  if (staff instanceof NextResponse) return staff
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim()
  if (!token) return NextResponse.json({ configured: false, problem: "TELEGRAM_BOT_TOKEN is not set." })
  const ask = async (method: string) => {
    try {
      const res = await fetch(`https://api.telegram.org/bot${token}/${method}`)
      return ((await res.json()) as { result?: Record<string, unknown> }).result ?? null
    } catch {
      return null
    }
  }
  const [me, hook] = await Promise.all([ask("getMe"), ask("getWebhookInfo")])
  return NextResponse.json({
    configured: true,
    bot: me?.username ?? null,
    usernameMatches: me?.username === process.env.TELEGRAM_BOT_USERNAME?.trim(),
    webhook: hook?.url ?? null,
    webhookMatches: hook?.url === `${appUrl()}/api/telegram/webhook`,
    waitingUpdates: hook?.pending_update_count ?? null,
    lastError: hook?.last_error_message ?? null,
    secretSet: Boolean(process.env.TELEGRAM_WEBHOOK_SECRET?.trim()),
  })
}

// POST /api/telegram/setup  Point the bot's webhook at this site (docs/TELEGRAM.md, step 3).
export async function POST() {
  const staff = await staffForApi("features.edit")
  if (staff instanceof NextResponse) return staff
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim()
  if (!secret) return NextResponse.json({ error: "Set TELEGRAM_WEBHOOK_SECRET first." }, { status: 400 })
  const ok =
    (await telegramApi("setWebhook", {
      url: `${appUrl()}/api/telegram/webhook`,
      secret_token: secret,
      allowed_updates: ["message", "callback_query"],
    })) &&
    (await telegramApi("setMyCommands", { commands: commands("en") }))
  // The same menu in each site language Telegram can address (two-letter codes only, so not Pidgin). Best effort.
  if (ok) {
    for (const { code } of SITE_LANGUAGES) {
      if (code === "en" || code.length !== 2) continue
      await loadLanguage(code)
      await telegramApi("setMyCommands", { commands: commands(code), language_code: code })
    }
  }
  if (ok) await logAdminAction(staff, "telegram.setup", { type: "telegram", after: { webhook: `${appUrl()}/api/telegram/webhook` } })
  return NextResponse.json({ ok }, { status: ok ? 200 : 502 })
}
