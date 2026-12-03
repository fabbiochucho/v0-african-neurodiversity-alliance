-- Feature audit 2026-12-02: two things that could not work as written. Safe to run more than once.

-- 1. Accepting a team invite for a learner under 18 (or with no age) always failed when the invite
--    carried approve, manage plan, invite or export, which the Parent and Guardian presets always do.
--    The under-18 check ran on every update, including the invitee's own acceptance, which changes
--    no permissions. It now runs only when a row is created or its permissions change.
create or replace function public.support_team_guard_permissions()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  learner_owner uuid;
  learner_age integer;
begin
  select user_id, age into learner_owner, learner_age from public.learner_profiles where id = new.learner_id;

  if (tg_op = 'INSERT' or new.permissions is distinct from old.permissions)
    and new.permissions && array['approve', 'manage_plan', 'invite', 'export']
    and (learner_age is null or learner_age < 18)
    and auth.uid() is distinct from learner_owner
    and coalesce(current_setting('request.jwt.claims', true)::jsonb ->> 'role', '') <> 'service_role'
  then
    raise exception 'For learners under 18, only their parent or guardian can grant approve, manage plan, invite or export.';
  end if;

  if tg_op = 'UPDATE' and new.permissions is distinct from old.permissions
    and auth.uid() is distinct from learner_owner
    and coalesce(current_setting('request.jwt.claims', true)::jsonb ->> 'role', '') <> 'service_role'
  then
    raise exception 'Only the learner''s owner can change permissions.';
  end if;

  return new;
end;
$$;

-- 2. Community posts and replies showed "Community member" for everyone but yourself: the page read
--    names from profiles, which each person can only read for their own row. This returns the first
--    name only, and only for people who have posted or replied. Nothing else about a profile is exposed.
create or replace function public.community_author_names(author_ids uuid[])
returns table (id uuid, first_name text)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.first_name
  from public.profiles p
  where p.id = any (author_ids)
    and (
      exists (select 1 from public.community_posts c where c.user_id = p.id)
      or exists (select 1 from public.community_replies r where r.user_id = p.id)
    );
$$;

revoke all on function public.community_author_names(uuid[]) from public;
grant execute on function public.community_author_names(uuid[]) to anon, authenticated;
