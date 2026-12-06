"use client"

import { useCallback, useEffect, useState } from "react"
import { Turnstile, TURNSTILE_SITE_KEY } from "@/components/turnstile"
import { IMOYE_WEB_ORIGIN } from "@/lib/imoye-web"

// The IMOYE phone app shows this page inside its sign-in screen. ANDA sign-in
// needs a Turnstile token, and Turnstile only runs on ANDA's own pages, so this
// page gets the token and hands it to the app. It handles no email or password.
// The IMOYE web app (for iPhone) shows this page in a frame instead; the token is
// then posted to that one site and to no other, whoever framed the page.
declare global {
  interface Window {
    ReactNativeWebView?: { postMessage: (message: string) => void }
  }
}

function tell(message: string) {
  window.ReactNativeWebView?.postMessage(message)
  if (window.parent !== window) window.parent.postMessage({ imoyeCaptcha: message }, IMOYE_WEB_ORIGIN)
}

export default function ImoyeCaptchaPage() {
  const onToken = useCallback((token: string | null) => tell(token ?? ""), [])
  // When the check fails, say so here and tell the app the code, so the person is not left waiting.
  const [problem, setProblem] = useState<string | null>(null)
  const onError = useCallback((code: string) => {
    setProblem(code)
    tell("error:" + code)
  }, [])

  // No Turnstile configured (local development): tell the app no token is needed.
  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) tell("off")
  }, [])

  return (
    <main id="main-content" className="p-2">
      <h1 className="sr-only">Security check for the ÌMÒYE app</h1>
      {TURNSTILE_SITE_KEY ? <Turnstile onToken={onToken} onError={onError} /> : <p className="text-sm">No security check is needed here.</p>}
      {problem ? <p role="alert" className="text-sm">The security check could not finish (code {problem}).</p> : null}
    </main>
  )
}
