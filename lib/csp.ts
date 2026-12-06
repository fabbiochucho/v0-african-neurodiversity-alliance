// Content-Security-Policy built per request in middleware.ts. Scripts must
// carry this request's nonce; 'strict-dynamic' lets those scripts load the
// rest (Next.js chunks, Vercel Analytics, Cloudflare Turnstile), so no inline
// script runs unless the server stamped it.
// No other site may frame an ANDA page, with one exception: the IMOYE web app
// may frame the security-check page, which handles no email or password.
import { IMOYE_CAPTCHA_PATH, IMOYE_WEB_ORIGIN } from "@/lib/imoye-web"

export function buildCsp(nonce: string, path = "") {
  const dev = process.env.NODE_ENV !== "production"
  // CI's signed-in tests run against a local Supabase on http://127.0.0.1.
  const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""
  const localSupabase = /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/?$/.test(supabase) ? ` ${supabase.replace(/\/$/, "")}` : ""
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""} https://challenges.cloudflare.com`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    `connect-src 'self' https://*.supabase.co wss://*.supabase.co https://challenges.cloudflare.com${localSupabase}`,
    "frame-src https://challenges.cloudflare.com",
    `frame-ancestors 'self'${path === IMOYE_CAPTCHA_PATH ? ` ${IMOYE_WEB_ORIGIN}` : ""}`,
    "base-uri 'self'",
    "object-src 'none'",
    "form-action 'self'",
  ].join("; ")
}
