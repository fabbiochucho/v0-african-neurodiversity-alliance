import { appUrl, escapeHtml } from "@/lib/digest"
import { emailText } from "@/lib/email-text"
import { COPYRIGHT_HOLDER, LEGAL_POSTAL_ADDRESS } from "@/lib/legal"

// Welcome and check-in reminder emails, sent by app/api/cron/lifecycle-emails
// in the language saved on the account (profiles.language), English if none.

function shell(attrs: string, body: string, footer: string): string {
  return `<!doctype html><html ${attrs}><body style="margin:0;background:#f5f8f7;font-family:Arial,Helvetica,sans-serif;color:#1e2a27">
<div style="max-width:600px;margin:0 auto;padding:24px 16px">
<p style="font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#2A7A69;font-weight:bold;margin:0">Africa NeuroDiversity Alliance</p>
${body}
<p style="margin:24px 0 0;font-size:12px;color:#5b6b67">${footer}</p>
<p style="margin:8px 0 0;font-size:12px;color:#5b6b67">${COPYRIGHT_HOLDER}, ${LEGAL_POSTAL_ADDRESS}</p>
</div></body></html>`
}

const button = (href: string, label: string) =>
  `<p><a href="${escapeHtml(href)}" style="display:inline-block;background:#2A7A69;color:#ffffff;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:bold">${label}</a></p>`

export function welcomeEmail(firstName: string | null, lang: string = "en") {
  const { h, plain, attrs } = emailText(lang)
  const base = appUrl()
  return {
    subject: plain("email.welcome.subject"),
    html: shell(
      attrs,
      `<h1 style="font-size:24px;margin:4px 0 16px">${h("email.welcome.subject")}</h1>
<p>${firstName ? h("email.hello", { name: firstName }) : h("email.helloNoName")}</p>
<p>${h("email.welcome.intro")}</p>
<ol>
<li>${h("email.welcome.step1")}</li>
<li>${h("email.welcome.step2")}</li>
<li>${h("email.welcome.step3")}</li>
</ol>
${button(`${base}/dashboard`, h("email.welcome.button"))}
<p>${h("email.welcome.questions")}</p>`,
      h("email.welcome.footer"),
    ),
  }
}

export function reminderEmail(firstName: string | null, optOutUrl: string, lang: string = "en") {
  const { h, plain, attrs } = emailText(lang)
  const base = appUrl()
  return {
    subject: plain("email.reminder.subject"),
    html: shell(
      attrs,
      `<h1 style="font-size:22px;margin:4px 0 16px">${h("email.reminder.subject")}</h1>
<p>${firstName ? h("email.hello", { name: firstName }) : h("email.helloNoName")}</p>
<p>${h("email.reminder.body")}</p>
${button(`${base}/dashboard`, h("email.reminder.button"))}`,
      `${h("email.reminder.footer")} <a href="${escapeHtml(optOutUrl)}" style="color:#5b6b67">${h("email.reminder.stop")}</a>.`,
    ),
  }
}
