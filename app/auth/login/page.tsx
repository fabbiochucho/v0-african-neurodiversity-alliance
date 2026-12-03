"use client"

import type React from "react"

import { Suspense, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { createClient } from "@/lib/supabase/client"
import { Icons } from "@/lib/icons"
import { Turnstile, TURNSTILE_SITE_KEY } from "@/components/turnstile"
import { useT } from "@/components/language-provider"

function LoginForm() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const [captchaKey, setCaptchaKey] = useState(0)
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = createClient()
  const tr = useT()

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
        options: { captchaToken: captchaToken ?? undefined },
      })

      if (signInError) {
        setCaptchaToken(null)
        setCaptchaKey((k) => k + 1)
        setError(signInError.message)
        setLoading(false)
        return
      }

      // Supports e.g. /auth/login?redirect=/connect?token=... so flows like
      // the federation "Connect account" handshake can send a signed-out
      // user to log in and land back where they started. Only relative paths
      // are honored to avoid an open redirect.
      // Most pages send ?redirectTo=, the federation handshake sends ?redirect=.
      // "//host" and "/\host" leave the site, so only a single leading slash counts.
      const redirectTo = searchParams.get("redirectTo") ?? searchParams.get("redirect")
      router.push(redirectTo && /^\/(?![/\\])/.test(redirectTo) ? redirectTo : "/dashboard")
    } catch (err) {
      setError(tr("auth.genericError"))
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-background/50 px-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center space-y-2">
          <div className="flex justify-center mb-4">
            <div className="text-4xl font-bold bg-gradient-to-r from-primary to-terracotta bg-clip-text text-transparent">
              ANDA
            </div>
          </div>
          <h1 className="text-3xl font-bold text-foreground">{tr("auth.welcomeBack")}</h1>
          <p className="text-muted-foreground">{tr("auth.signInIntro")}</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          {error && (
            <div className="p-4 bg-destructive/10 border border-destructive/30 rounded-lg flex items-start gap-3">
              <Icons.AlertCircle className="w-5 h-5 text-destructive mt-0.5 flex-shrink-0" />
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}

          <div className="space-y-2">
            <label htmlFor="email" className="text-sm font-medium text-foreground">
              {tr("auth.email")}
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              className="w-full px-4 py-2 border border-input rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="password" className="text-sm font-medium text-foreground">
              {tr("auth.password")}
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              className="w-full px-4 py-2 border border-input rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
            />
            <p className="text-sm">
              <Link href="/auth/forgot-password" className="text-primary underline">
                {tr("auth.forgotPassword")}
              </Link>
            </p>
          </div>

          <Turnstile key={captchaKey} onToken={setCaptchaToken} />

          <button
            type="submit"
            disabled={loading || (!!TURNSTILE_SITE_KEY && !captchaToken)}
            className="w-full py-2 px-4 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 disabled:opacity-50 transition"
          >
            {loading ? tr("auth.signingIn") : tr("auth.signIn")}
          </button>
        </form>

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-input"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-2 bg-background text-muted-foreground">{tr("auth.noAccount")}</span>
          </div>
        </div>

        <Link
          href="/auth/sign-up"
          className="block w-full text-center py-2 px-4 border border-primary text-primary rounded-lg font-medium hover:bg-primary/5 transition"
        >
          {tr("auth.createAccount")}
        </Link>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  )
}
