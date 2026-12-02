import { describe, expect, it } from "vitest"
import { reminderEmail, welcomeEmail } from "@/lib/lifecycle-emails"
import { loadLanguage, t } from "@/lib/i18n"
import { NEWSLETTER_CONSENT } from "@/lib/newsletter"
import { inviteEmail } from "@/lib/support-team-invite"

describe("lifecycle emails", () => {
  it("escapes the first name", () => {
    expect(welcomeEmail("<b>Ada</b>").html).toContain("Hello &lt;b&gt;Ada&lt;/b&gt;,")
    expect(welcomeEmail(null).html).toContain("Hello,")
  })

  it("puts the opt-out link in every reminder", () => {
    const url = "https://anda.becomechange.institute/api/email/reminders-off?token=abc"
    expect(reminderEmail("Ada", url).html).toContain(`href="${url}"`)
  })
})

describe("emails in the reader's language", () => {
  it("writes the email in the language given, right-to-left for Arabic, and still escapes names", async () => {
    expect(welcomeEmail("Ada", "fr").html).toContain('lang="fr" dir="ltr"')
    expect(welcomeEmail("Ada", "fr").subject).not.toBe(welcomeEmail("Ada").subject)
    await loadLanguage("ar")
    const ar = reminderEmail("<b>Ada</b>", "https://x.test/off", "ar")
    expect(ar.html).toContain('lang="ar" dir="rtl"')
    expect(ar.html).toContain("&lt;b&gt;Ada&lt;/b&gt;")
    expect(ar.html).not.toContain("Hello")
    const invite = inviteEmail({ learnerName: "<i>Bo</i>", role: "teacher", inviterName: "Mum", link: "https://x.test/i", lang: "pt" })
    expect(invite.html).toContain("&lt;i&gt;Bo&lt;/i&gt;")
    expect(invite.subject).toContain("<i>Bo</i>") // subjects are plain text
  })

  it("falls back to English for a language that isn't loaded or known", () => {
    expect(welcomeEmail(null, "xx").html).toContain("Hello,")
  })

  it("keeps the English newsletter consent sentence equal to the stored one", () => {
    expect(t("account.privacy.news.consent", {}, "en")).toBe(NEWSLETTER_CONSENT)
  })
})

describe("the answered-question email", () => {
  it("is written in the language given and escapes the link", async () => {
    const { answeredEmail } = await import("@/lib/reviewed-answers")
    expect(answeredEmail("https://x.test/ask/mine").html).toContain("Your question has an answer")
    const fr = answeredEmail('https://x.test/"><b>', "fr")
    expect(fr.html).toContain('lang="fr" dir="ltr"')
    expect(fr.html).not.toContain("Your question has an answer")
    expect(fr.html).toContain("&quot;&gt;&lt;b&gt;")
  })
})
