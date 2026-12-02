// Support Team members. Access is per-member permissions (lib/team-permissions.ts,
// enforced by public.has_permission() in scripts/044); the role is a preset label.
import { isPreset, type Permission } from "@/lib/team-permissions"
import { t, type MessageKey } from "@/lib/i18n"

export interface SupportTeamMember {
  id: string
  learner_id: string
  learner_name: string
  invited_email: string
  role: string
  permissions?: Permission[] | null
  status: "pending" | "active"
  member_user_id: string | null
  invite_expires_at?: string | null
}

const LOCALES: Record<string, string> = { fr: "fr-FR", pt: "pt-PT" }

// The words are the team.role.* and team.perm.* messages; their English is the same as PRESET_LABELS and PERMISSION_LABELS.
export function roleLabel(role: string, lang: string = "en"): string {
  return isPreset(role) || role === "caregiver" ? t(`team.role.${role}` as MessageKey, {}, lang) : role
}

/** "Can view the plan and progress, log progress and comment." */
export function describePermissions(perms: Permission[] | null | undefined, lang: string = "en"): string {
  const list = (perms ?? []).map((p) => t(`team.perm.${p}` as MessageKey, {}, lang).toLowerCase())
  if (list.length === 0) return t("team.noAccess", {}, lang)
  return t("team.can", { list: new Intl.ListFormat(LOCALES[lang] ?? "en-GB", { type: "conjunction" }).format(list) }, lang)
}

/** Lower-cased, trimmed email if it looks like one; null otherwise. */
export function normaliseInviteEmail(value: unknown): string | null {
  if (typeof value !== "string") return null
  const email = value.trim().toLowerCase()
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254 ? email : null
}
