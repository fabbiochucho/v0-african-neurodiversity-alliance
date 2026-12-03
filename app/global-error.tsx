"use client"

import { useEffect, useState } from "react"
import { isSiteLanguage, SITE_LANGUAGE_COOKIE, t, type SiteLanguage } from "@/lib/i18n"

// Last-resort error boundary (replaces the root layout), so it carries its
// own minimal markup and inline styles in the calm palette. The language
// provider lives in the root layout, so the language is read from the cookie.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const [lang, setLang] = useState<SiteLanguage>("en")
  useEffect(() => {
    const chosen = document.cookie.match(new RegExp(`(?:^|; )${SITE_LANGUAGE_COOKIE}=([^;]*)`))?.[1]
    if (isSiteLanguage(chosen)) setLang(chosen)
  }, [])
  return (
    <html lang={lang}>
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#faf7f2", color: "#2b2420" }}>
        <main id="main-content" role="alert" style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div style={{ maxWidth: 420, textAlign: "center" }}>
            <h1 style={{ fontSize: 24, fontWeight: 600 }}>{t("error.title", {}, lang)}</h1>
            <p style={{ color: "#6b5f57" }}>{t("error.body", {}, lang)}</p>
            <button
              type="button"
              onClick={reset}
              style={{ marginTop: 16, padding: "10px 18px", borderRadius: 8, border: "none", background: "#2a7a69", color: "#fff", fontSize: 16, cursor: "pointer" }}
            >
              {t("error.retry", {}, lang)}
            </button>
          </div>
        </main>
      </body>
    </html>
  )
}
