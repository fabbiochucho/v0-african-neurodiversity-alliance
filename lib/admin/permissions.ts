// Admin roles and what each may do. The one place permissions are defined: server checks
// (lib/admin.ts) and the links shown in the admin panel both read from here.

export const STAFF_ROLES = ["super_admin", "support", "finance", "engineering", "clinical_reviewer", "read_only"] as const
export type StaffRole = (typeof STAFF_ROLES)[number]

export const ROLE_LABELS: Record<StaffRole, string> = {
  super_admin: "Super admin",
  support: "Support",
  finance: "Finance",
  engineering: "Engineering",
  clinical_reviewer: "Clinical reviewer",
  read_only: "Read-only",
}

export const PERMISSIONS = [
  "dashboard.read",
  "audit.read",
  "staff.manage",
  "users.read",
  "users.reveal_pii",
  "users.view_as", // read-only "view as" only: no acting as a user on ANDA (children's data)
  "users.suspend",
  "users.manage", // password reset, revoke sessions, verify email, soft-delete and restore
  "billing.read",
  "billing.refund",
  "plans.grant", // give or end a plan without a payment (scripts/069); super admin only
  "community.moderate", // reported community posts: keep or remove (scripts/071)
  "privacy.requests", // the register of data requests (scripts/071)
  "features.edit",
  "content.edit",
  "content.publish",
  "newsletter.send",
  "newsletter.export",
  "directory.moderate",
  "feeds.moderate",
  "translations.manage",
  "support.notes",
  "exports.run",
  "bulk.run",
  "health.read",
  "answers.write", // write reviewed answers and reply to questions for an expert
  "answers.approve", // approve a reviewed answer someone else wrote, checked against its sources (scripts/061)
  "clinical.approve", // confirm an answer as a clinician; only the clinical_reviewer role, never by being super admin
] as const
export type Permission = (typeof PERMISSIONS)[number]

const READ: Permission[] = ["dashboard.read", "users.read", "billing.read", "health.read"]

export const ROLE_PERMISSIONS: Record<StaffRole, readonly Permission[]> = {
  super_admin: PERMISSIONS.filter((p) => p !== "clinical.approve"),
  support: [...READ, "users.reveal_pii", "users.view_as", "users.suspend", "users.manage", "support.notes", "directory.moderate", "feeds.moderate", "answers.write", "community.moderate", "privacy.requests"],
  finance: [...READ, "billing.refund", "users.reveal_pii", "exports.run"],
  engineering: [...READ, "audit.read", "features.edit", "translations.manage"],
  clinical_reviewer: ["dashboard.read", "answers.write", "answers.approve", "clinical.approve"],
  read_only: READ,
}

export function can(role: StaffRole | null | undefined, permission: Permission): boolean {
  return !!role && ROLE_PERMISSIONS[role].includes(permission)
}

export const isStaffRole = (v: unknown): v is StaffRole => STAFF_ROLES.includes(v as StaffRole)
