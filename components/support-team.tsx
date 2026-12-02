"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import type { SupportTeamMember } from "@/lib/support-team"
import {
  isMinor,
  MINOR_RESTRICTED,
  PERMISSIONS,
  PRESET_PERMISSIONS,
  PRESETS,
  isPreset,
  type Permission,
  type Preset,
} from "@/lib/team-permissions"
import { calmMessage } from "@/lib/calm"
import { useLang, useT } from "@/components/language-provider"
import type { MessageKey } from "@/lib/i18n"

const LOCALES = { en: "en-GB", fr: "fr-FR", pt: "pt-PT" } as const

/** Role and permission wording in the site language. */
function useTeamWords() {
  const tr = useT()
  const lang = useLang()
  const role = (r: string) => (isPreset(r) || r === "caregiver" ? tr(`team.role.${r}` as MessageKey) : r)
  // "Can view the plan and progress, log progress and comment."
  const can = (perms: Permission[] | null | undefined) =>
    perms?.length
      ? tr("team.can", {
          list: new Intl.ListFormat(LOCALES[lang], { type: "conjunction" }).format(
            perms.map((p) => tr(`team.perm.${p}` as MessageKey).toLowerCase()),
          ),
        })
      : tr("team.noAccess")
  return { tr, role, can }
}

function useAction() {
  const router = useRouter()
  const tr = useT()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(url: string, init: RequestInit): Promise<{ emailSent?: boolean; link?: string } | null> {
    setBusy(true)
    setError(null)
    try {
      const res = await fetch(url, { headers: { "Content-Type": "application/json" }, ...init })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || tr("team.saveError"))
      router.refresh()
      return data
    } catch (err) {
      setError(calmMessage(err, tr("state.saveFailed")))
      return null
    } finally {
      setBusy(false)
    }
  }

  return { busy, error, run }
}

function PermissionPicker({
  preset,
  permissions,
  onChange,
  minor,
}: {
  preset: Preset
  permissions: Permission[]
  onChange: (preset: Preset, permissions: Permission[]) => void
  minor: boolean
}) {
  const tr = useT()
  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium space-y-1">
        <span>{tr("team.roleLabel")}</span>
        <select
          value={preset}
          onChange={(e) => {
            const p = e.target.value as Preset
            onChange(p, PRESET_PERMISSIONS[p])
          }}
          className="w-full px-3 py-2 border rounded-lg bg-background"
        >
          {PRESETS.map((p) => (
            <option key={p} value={p}>
              {tr(`team.role.${p}` as MessageKey)}
            </option>
          ))}
        </select>
      </label>
      <fieldset>
        <legend className="text-sm font-medium mb-1">{tr("team.whatCanDo")}</legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-sm">
          {PERMISSIONS.map((p) => (
            <label key={p} className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={permissions.includes(p)}
                disabled={p === "view"}
                onChange={(e) =>
                  onChange(preset, e.target.checked ? [...permissions, p] : permissions.filter((x) => x !== p))
                }
              />
              {tr(`team.perm.${p}` as MessageKey)}
              {minor && MINOR_RESTRICTED.includes(p) && <span className="text-xs text-muted-foreground">{tr("team.onlyYou")}</span>}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  )
}

/** Owner view: who's on this person's team, what each can do, and invites. */
export function TeamManager({
  learnerId,
  members,
  emailConfigured,
  learnerAge,
}: {
  learnerId: string
  members: SupportTeamMember[]
  emailConfigured: boolean
  learnerAge: number | null
}) {
  const { busy, error, run } = useAction()
  const { tr, role, can } = useTeamWords()
  const [notice, setNotice] = useState<{ text: string; link?: string } | null>(null)
  const [email, setEmail] = useState("")
  const [preset, setPreset] = useState<Preset>("teacher")
  const [permissions, setPermissions] = useState<Permission[]>(PRESET_PERMISSIONS.teacher)
  const [editing, setEditing] = useState<{ id: string; preset: Preset; permissions: Permission[] } | null>(null)
  const minor = isMinor(learnerAge)

  function report(result: { emailSent?: boolean; link?: string } | null, to: string) {
    if (!result) return
    setNotice(
      result.emailSent
        ? { text: tr("team.emailed", { email: to }) }
        : {
            text: tr("team.shareLink"),
            link: result.link,
          },
    )
  }

  return (
    <div className="space-y-4">
      {minor && (
        <p className="text-sm text-muted-foreground">{tr("team.minorNote")}</p>
      )}
      {members.length === 0 ? (
        <p className="text-sm text-muted-foreground">{tr("team.empty")}</p>
      ) : (
        <ul className="space-y-2">
          {members.map((m) => (
            <li key={m.id} className="rounded-lg border p-3 text-sm space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  {m.invited_email} · {role(m.role)}
                  {m.status === "pending" && (
                    <span className="text-muted-foreground">
                      {" "}
                      · {m.invite_expires_at && new Date(m.invite_expires_at) <= new Date() ? tr("team.inviteExpired") : tr("team.invitePending")}
                    </span>
                  )}
                </span>
                <span className="flex gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    onClick={() =>
                      setEditing(
                        editing?.id === m.id
                          ? null
                          : { id: m.id, preset: isPreset(m.role) ? m.role : "other_professional", permissions: m.permissions ?? ["view"] },
                      )
                    }
                  >
                    {tr("team.permissions")}
                  </Button>
                  {m.status === "pending" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={busy}
                      onClick={async () =>
                        report(await run(`/api/team/${m.id}`, { method: "POST", body: JSON.stringify({ action: "resend" }) }), m.invited_email)
                      }
                    >
                      {tr("team.resend")}
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" disabled={busy} onClick={() => run(`/api/team/${m.id}`, { method: "DELETE" })}>
                    {m.status === "pending" ? tr("team.revoke") : tr("team.remove")}
                  </Button>
                </span>
              </div>
              <p className="text-muted-foreground">{can(m.permissions)}</p>
              {editing?.id === m.id && (
                <div className="space-y-2 border-t pt-2">
                  <PermissionPicker
                    preset={editing.preset}
                    permissions={editing.permissions}
                    minor={minor}
                    onChange={(p, perms) => setEditing({ id: m.id, preset: p, permissions: perms })}
                  />
                  <Button
                    size="sm"
                    disabled={busy}
                    onClick={async () => {
                      if (
                        await run(`/api/team/${m.id}`, {
                          method: "PATCH",
                          body: JSON.stringify({ preset: editing.preset, permissions: editing.permissions }),
                        })
                      )
                        setEditing(null)
                    }}
                  >
                    {tr("team.savePermissions")}
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <form
        className="space-y-3 rounded-lg border p-4"
        onSubmit={async (e) => {
          e.preventDefault()
          const result = await run("/api/team", {
            method: "POST",
            body: JSON.stringify({ learner_id: learnerId, email, preset, permissions }),
          })
          if (result) {
            report(result, email)
            setEmail("")
          }
        }}
      >
        <h3 className="font-semibold">{tr("team.inviteSomeone")}</h3>
        <label className="block text-sm font-medium space-y-1">
          <span>{tr("team.email")}</span>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg bg-background"
            placeholder="teacher@example.com"
          />
        </label>
        <PermissionPicker
          preset={preset}
          permissions={permissions}
          minor={minor}
          onChange={(p, perms) => {
            setPreset(p)
            setPermissions(perms)
          }}
        />
        <p className="text-xs text-muted-foreground">
          {emailConfigured ? tr("team.emailHelp") : tr("team.noEmailHelp")}
        </p>
        <Button type="submit" disabled={busy || !email}>
          {tr("team.invite")}
        </Button>
      </form>
      {notice && (
        <div role="status" className="rounded-lg border p-3 text-sm space-y-1">
          <p>{notice.text}</p>
          {notice.link && <code className="block break-all text-xs">{notice.link}</code>}
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

/** Member view (journey page): which team they're on and what they can do. */
export function MembershipNote({ name, role, permissions }: { name: string; role: string; permissions: Permission[] }) {
  const words = useTeamWords()
  return (
    <p className="mt-2 text-sm text-muted-foreground">
      {words.tr("team.memberAs", { name, role: words.role(role) })} {words.can(permissions)}
    </p>
  )
}

/** Invitee view: pending invites addressed to the signed-in user's email. */
export function PendingInvites({ invites }: { invites: SupportTeamMember[] }) {
  const { busy, error, run } = useAction()
  const { tr, role, can } = useTeamWords()
  if (invites.length === 0) return null

  return (
    <section aria-labelledby="invites-heading" className="rounded-lg border border-primary/30 bg-primary/5 p-6 space-y-3">
      <h2 id="invites-heading" className="text-lg font-semibold">
        {tr("team.invitations")}
      </h2>
      <ul className="space-y-2">
        {invites.map((inv) => {
          const [joinBefore, joinAfter] = tr("team.join", { role: role(inv.role) }).split("{name}")
          return (
          <li key={inv.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span>
              {joinBefore}<strong>{inv.learner_name}</strong>{joinAfter}{" "}
              <span className="text-muted-foreground">{can(inv.permissions)}</span>
            </span>
            <Button size="sm" disabled={busy} onClick={() => run(`/api/team/${inv.id}`, { method: "POST" })}>
              {tr("team.accept")}
            </Button>
          </li>
          )
        })}
      </ul>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </section>
  )
}
