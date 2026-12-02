-- Review 2026-12-02: three places where the row's owner could change a column that other rules trust.
-- Safe to run more than once.

-- 1. profiles: email, role and organization_id are trusted elsewhere (staff are added by profile email,
--    feature targets and the learner read policy use organization_id), but the owner could set them to
--    anything. A signed-in user's writes now keep those three as they were; the sign-up trigger, the
--    service role and SQL run by an admin (no auth.uid()) are unaffected.
create or replace function public.profiles_protect_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.email := (select email from auth.users where id = auth.uid());
    new.role := 'user';
    new.organization_id := null;
  else
    new.email := old.email;
    new.role := old.role;
    new.organization_id := old.organization_id;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_columns on public.profiles;
create trigger profiles_protect_columns
  before insert or update on public.profiles
  for each row
  execute function public.profiles_protect_columns();

-- Keep profiles.email equal to the sign-in email when someone changes it.
create or replace function public.handle_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute function public.handle_user_email_change();

-- Put right any profile whose email no longer matches its sign-in email (two steps, because email is unique).
update public.profiles p set email = null
  from auth.users u where u.id = p.id and p.email is distinct from u.email;
update public.profiles p set email = u.email
  from auth.users u where u.id = p.id and p.email is null and u.email is not null;

-- 2. ieps and reports: the update policies checked who made the row but not which learner it points
--    to, so a plan or report could be moved onto another family's child. 012 fixed this for inserts only.
drop policy if exists "ieps_update_own" on public.ieps;
create policy "ieps_update_own"
  on public.ieps for update
  using (created_by = auth.uid())
  with check (
    created_by = auth.uid()
    and exists (
      select 1 from public.learner_profiles
      where learner_profiles.id = ieps.learner_id
      and learner_profiles.user_id = auth.uid()
    )
  );

drop policy if exists "reports_update_own" on public.reports;
create policy "reports_update_own"
  on public.reports for update
  using (
    exists (
      select 1 from public.learner_profiles
      where learner_profiles.id = reports.learner_id
      and learner_profiles.user_id = auth.uid()
    ) or generated_by = auth.uid()
  )
  with check (
    exists (
      select 1 from public.learner_profiles
      where learner_profiles.id = reports.learner_id
      and learner_profiles.user_id = auth.uid()
    )
  );

-- 3. community_posts: the author could pin their own post.
drop policy if exists "community_posts_insert_own" on public.community_posts;
create policy "community_posts_insert_own"
  on public.community_posts for insert
  with check (user_id = auth.uid() and is_pinned = false);
