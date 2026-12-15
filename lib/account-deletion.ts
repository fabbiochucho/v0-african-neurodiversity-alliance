// Permanently deletes one account and everything in it. Used by self-service deletion
// (app/api/account/delete) and by the 30-day purge of accounts staff soft-deleted.
// Kept: payment records (subscriptions.user_id becomes null; see scripts/043).
import type { createServiceClient } from "@/lib/supabase/service"

type Service = ReturnType<typeof createServiceClient>

async function listAll(service: Service, bucket: string, prefix: string): Promise<string[]> {
  const { data } = await service.storage.from(bucket).list(prefix, { limit: 1000 })
  const out: string[] = []
  for (const item of data ?? []) {
    const path = `${prefix}/${item.name}`
    // Folders come back without an id.
    if (item.id) out.push(path)
    else out.push(...(await listAll(service, bucket, path)))
  }
  return out
}

// Which learner files go with an account. A learner that was handed over (scripts/086) keeps
// its files in the folder of the account that uploaded them, so the folder alone does not say
// whose they are: the learner's record rows do.
export function learnerFilesToDelete(inOwnFolder: string[], ofOwnLearners: string[], ofOtherLearners: string[]): string[] {
  const keep = new Set(ofOtherLearners)
  return [...new Set([...inOwnFolder, ...ofOwnLearners])].filter((path) => !keep.has(path))
}

export async function deleteAccountData(service: Service, uid: string): Promise<void> {
  const { data: learners } = await service.from("learner_profiles").select("id").eq("user_id", uid)
  const learnerIds = (learners ?? []).map((l) => l.id as string)

  // 1. Files in Storage (not covered by database cascades).
  const branding = await listAll(service, "branding", uid).catch(() => [])
  if (branding.length > 0) await service.storage.from("branding").remove(branding)

  const inOwnFolder = await listAll(service, "learner-files", uid).catch(() => [])
  const records = () => service.from("learner_records").select("file_path, learner_id").not("file_path", "is", null)
  const inFolder = await records().like("file_path", `${uid}/%`)
  const ofLearners = await records().in("learner_id", learnerIds)
  // Without the rows we cannot tell which files belong to a learner someone else now holds.
  if (inFolder.error) throw inFolder.error
  if (ofLearners.error) throw ofLearners.error
  const mine = new Set(learnerIds)
  const learnerFiles = learnerFilesToDelete(
    inOwnFolder,
    (ofLearners.data ?? []).map((r) => r.file_path as string),
    (inFolder.data ?? []).filter((r) => !mine.has(r.learner_id)).map((r) => r.file_path as string),
  )
  if (learnerFiles.length > 0) await service.storage.from("learner-files").remove(learnerFiles)

  // IMOYE evidence files and receipts are stored under the learner's id (scripts/070, 077).
  for (const learner of learners ?? []) {
    for (const bucket of ["imoye-evidence", "imoye-receipts"]) {
      const paths = await listAll(service, bucket, learner.id).catch(() => [])
      if (paths.length > 0) await service.storage.from(bucket).remove(paths)
    }
  }

  // 2. Learners and everything under them (IEPs, goals, check-ins,
  //    reports, snapshots, records, screenings, consents, team rows all
  //    cascade from learner_profiles).
  const { error: learnersError } = await service.from("learner_profiles").delete().eq("user_id", uid)
  if (learnersError) throw learnersError

  // 3. Teams this user is a member of, and any consents/usage rows.
  await service.from("support_team_members").delete().eq("member_user_id", uid)
  await service.from("ai_learner_consent_events").delete().eq("user_id", uid)
  await service.from("ai_companion_usage").delete().eq("user_id", uid)

  // 4. Mailing lists. The rows are keyed by email and would otherwise outlive the account.
  const { data: auth } = await service.auth.admin.getUserById(uid)
  const email = auth?.user?.email?.toLowerCase()
  await service.from("newsletter_subscribers").delete().eq("user_id", uid)
  if (email) {
    await service.from("newsletter_subscribers").delete().eq("email", email)
    await service.from("digest_subscribers").delete().eq("email", email)
  }

  // 5. The login itself. profiles and everything referencing it cascade;
  //    subscriptions keep their rows with user_id set to null.
  const { error: authError } = await service.auth.admin.deleteUser(uid)
  if (authError) throw authError
}
