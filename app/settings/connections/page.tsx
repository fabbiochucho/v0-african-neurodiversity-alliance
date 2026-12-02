"use client"

import { useCallback, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Navigation } from "@/components/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { isFederationEnabled, getSiblingAppUrl, describeScope } from "@/lib/federation/config"
import { calmMessage } from "@/lib/calm"
import { useLang, useT } from "@/components/language-provider"
import { t, type MessageKey } from "@/lib/i18n"

const DATE_LOCALES: Record<string, string> = { en: "en-GB", fr: "fr-FR", pt: "pt-PT" }

// Row shape returned from public.linked_accounts (see
// scripts/010_create_linked_accounts.sql).
interface LinkedAccount {
  id: string
  local_user_id: string
  remote_app: "alliance" | "neurafiki"
  remote_user_id: string
  remote_email: string | null
  status: "pending" | "active" | "revoked"
  scopes: string[]
  consent_version: string
  created_at: string
  revoked_at: string | null
}

const REMOTE_APP_LABELS: Record<string, string> = {
  neurafiki: "NeuRafiki",
  alliance: "Alliance",
}

export default function ConnectionsSettingsPage() {
  const router = useRouter()
  const tr = useT()
  const lang = useLang()
  const date = (iso: string) => new Date(iso).toLocaleDateString(DATE_LOCALES[lang])
  // Database values: shown translated when we have wording for them, as they are otherwise.
  const known = (key: string, fallback: string) => (t(key as MessageKey, {}, lang) === key ? fallback : t(key as MessageKey, {}, lang))
  const [accounts, setAccounts] = useState<LinkedAccount[]>([])
  const [loading, setLoading] = useState(true)
  const [connecting, setConnecting] = useState(false)
  const [revokingId, setRevokingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const federationEnabled = isFederationEnabled()

  const loadAccounts = useCallback(async () => {
    const supabase = createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      router.push("/auth/login?redirect=/settings/connections")
      return
    }

    const { data } = await supabase
      .from("linked_accounts")
      .select("*")
      .order("created_at", { ascending: false })

    setAccounts((data as LinkedAccount[]) || [])
    setLoading(false)
  }, [router])

  useEffect(() => {
    loadAccounts()
  }, [loadAccounts])

  async function handleConnect() {
    setConnecting(true)
    setError(null)

    try {
      const res = await fetch("/api/federation/link-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scopes: ["assessment_sync"] }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || tr("settings.conn.startFailed"))
      }

      const siblingUrl = getSiblingAppUrl()
      window.location.href = `${siblingUrl}/connect?token=${encodeURIComponent(data.token)}`
    } catch (err) {
      setError(calmMessage(err, tr("state.saveFailed")))
      setConnecting(false)
    }
  }

  async function handleRevoke(id: string) {
    setRevokingId(id)
    setError(null)

    try {
      const res = await fetch(`/api/federation/link/${id}`, { method: "PATCH" })
      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || tr("settings.conn.revokeFailed"))
      }

      setAccounts((prev) => prev.map((a) => (a.id === id ? (data as LinkedAccount) : a)))
    } catch (err) {
      setError(calmMessage(err, tr("state.saveFailed")))
    } finally {
      setRevokingId(null)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main id="main-content">

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="max-w-3xl mx-auto space-y-8">
          <div>
            <h1 className="text-4xl font-bold text-balance mb-2">{tr("settings.conn.title")}</h1>
            <p className="text-muted-foreground">
              {tr("settings.conn.intro")}
            </p>
          </div>

          {error && <div className="p-4 bg-destructive/10 border border-destructive/30 rounded-lg text-sm text-destructive">{error}</div>}

          <Card>
            <CardHeader>
              <CardTitle>{tr("settings.conn.yours")}</CardTitle>
              <CardDescription>{tr("settings.conn.yoursDesc")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {loading ? (
                <p className="text-sm text-muted-foreground">{tr("settings.conn.loading")}</p>
              ) : accounts.length === 0 ? (
                <p className="text-sm text-muted-foreground">{tr("settings.conn.none")}</p>
              ) : (
                accounts.map((account) => (
                  <div
                    key={account.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 border rounded-lg"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{REMOTE_APP_LABELS[account.remote_app] || account.remote_app}</span>
                        <Badge
                          variant={account.status === "active" ? "secondary" : "outline"}
                          className="capitalize"
                        >
                          {known(`settings.conn.status.${account.status}`, account.status)}
                        </Badge>
                      </div>
                      {account.remote_email && (
                        <p className="text-sm text-muted-foreground">{account.remote_email}</p>
                      )}
                      <div className="flex flex-wrap gap-2 pt-1">
                        {account.scopes.map((scope) => (
                          <Badge key={scope} variant="outline" className="text-xs" title={known(`settings.conn.scope.${scope}`, describeScope(scope))}>
                            {scope}
                          </Badge>
                        ))}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {tr("settings.conn.connectedOn", { date: date(account.created_at) })}
                        {account.revoked_at && ` · ${tr("settings.conn.revokedOn", { date: date(account.revoked_at) })}`}
                      </p>
                    </div>
                    {account.status === "active" && (
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleRevoke(account.id)}
                        disabled={revokingId === account.id}
                      >
                        {revokingId === account.id ? tr("settings.conn.revoking") : tr("settings.conn.revoke")}
                      </Button>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{tr("settings.conn.connect")}</CardTitle>
              <CardDescription>{tr("settings.conn.connectDesc")}</CardDescription>
            </CardHeader>
            <CardContent>
              {federationEnabled ? (
                <Button onClick={handleConnect} disabled={connecting} className="bg-primary hover:bg-primary/90">
                  {connecting ? tr("donate.redirecting") : tr("settings.conn.connect")}
                </Button>
              ) : (
                <p className="text-sm text-muted-foreground">{tr("settings.conn.disabled")}</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
      </main>
    </div>
  )
}
