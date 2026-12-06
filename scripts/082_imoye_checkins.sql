-- 082: IMOYE check-ins. Run 070 first.
--
-- The class teacher, the support teacher and the parent each rate the same few
-- areas for a day or for a week, without seeing what the others wrote. Only the
-- parent sees the three side by side. A parent may share one week with the
-- team; then, and only for that week, both teachers see the comparison too.
--
--   * A check-in is never changed or removed. A correction is a new check-in for
--     the same day or week; the newest one counts and the older ones stay.
--   * The view (class, support, home) follows from the writer's role. Nobody
--     writes in another view, or in someone else's name.
--   * A caregiver the parent invited takes part, in a fourth view (care), only
--     while a parent has switched that on for the learner. A caregiver reads
--     only their own check-ins, also in a week shared with the teachers.
--   * Ratings are steps 0 to 3 (not yet, with a lot of help, with a little
--     help, on their own). An area that was not seen is left out.
--   * Only parents are told that a check-in arrived.
--
-- New functions are named anda_for_imoye_* (not imoye_*): running 070 again
-- takes access away from every function called imoye_*.
-- Safe to run twice.

-- The ratings: an object whose keys are the five areas, or "t:" and a learning
-- target's id (weekly), each with a step from 0 to 3.
create or replace function public.anda_for_imoye_checkin_ratings_ok(p jsonb)
returns boolean language sql immutable as $$
  select case when jsonb_typeof(p) <> 'object' then false else not exists (
    select 1 from jsonb_each(p) e
    where not (
      (e.key in ('attention', 'communication', 'routines', 'mood', 'independence')
        or e.key ~ '^t:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')
      and e.value::text in ('0', '1', '2', '3')
    )
  ) end;
$$;

create table if not exists public.imoye_checkins (
  id uuid primary key,
  learner_id uuid not null references public.learner_profiles(id) on delete cascade,
  author_id uuid default auth.uid() references public.profiles(id) on delete set null,
  view text not null check (view in ('class', 'support', 'home', 'care')),
  period text not null check (period in ('day', 'week')),
  period_start date not null, -- the day, or the Monday of the week
  ratings jsonb not null default '{}'::jsonb check (public.anda_for_imoye_checkin_ratings_ok(ratings)),
  note text check (length(note) <= 1000),
  created_at timestamptz not null default now(),
  check (period = 'day' or extract(isodow from period_start) = 1),
  check (ratings <> '{}'::jsonb or length(trim(coalesce(note, ''))) > 0)
);
create index if not exists imoye_checkins_learner_idx on public.imoye_checkins (learner_id, period, period_start);

-- Weeks a parent has opened to the team.
create table if not exists public.imoye_checkin_shares (
  learner_id uuid not null references public.learner_profiles(id) on delete cascade,
  week_start date not null check (extract(isodow from week_start) = 1),
  shared_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (learner_id, week_start)
);

-- Learners whose parent lets the caregiver send check-ins. A row means yes.
create table if not exists public.imoye_checkin_caregivers (
  learner_id uuid primary key references public.learner_profiles(id) on delete cascade,
  allowed_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- The view a role writes in, or null for a role that takes no part.
create or replace function public.anda_for_imoye_checkin_view(p_learner uuid)
returns text language sql stable security definer set search_path = public as $$
  select case public.imoye_role(p_learner)
    when 'parent_admin' then 'home' when 'co_parent' then 'home'
    when 'class_teacher' then 'class' when 'support_teacher' then 'support'
    when 'caregiver' then (select 'care' from public.imoye_checkin_caregivers c where c.learner_id = p_learner) end;
$$;

-- Has a parent shared the week this date falls in?
create or replace function public.anda_for_imoye_week_shared(p_learner uuid, p_day date)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.imoye_checkin_shares s
                 where s.learner_id = p_learner and s.week_start = date_trunc('week', p_day)::date);
$$;

alter table public.imoye_checkins enable row level security;
alter table public.imoye_checkin_shares enable row level security;
alter table public.imoye_checkin_caregivers enable row level security;

-- Your own; everything, for a parent; a shared week, for the two teachers.
drop policy if exists imoye_checkins_select on public.imoye_checkins;
create policy imoye_checkins_select on public.imoye_checkins for select using (
  (author_id = auth.uid() and public.imoye_role(learner_id) is not null)
  or public.imoye_is_parent(learner_id)
  or (public.imoye_role(learner_id) in ('class_teacher', 'support_teacher')
      and public.anda_for_imoye_week_shared(learner_id, period_start))
);
drop policy if exists imoye_checkins_insert on public.imoye_checkins;
create policy imoye_checkins_insert on public.imoye_checkins for insert with check (
  author_id = auth.uid()
  and view = public.anda_for_imoye_checkin_view(learner_id)
  and period_start <= current_date + 1
);

drop policy if exists imoye_checkin_shares_select on public.imoye_checkin_shares;
create policy imoye_checkin_shares_select on public.imoye_checkin_shares for select using (public.imoye_role(learner_id) is not null);
drop policy if exists imoye_checkin_shares_insert on public.imoye_checkin_shares;
create policy imoye_checkin_shares_insert on public.imoye_checkin_shares for insert
  with check (shared_by = auth.uid() and public.imoye_is_parent(learner_id));
drop policy if exists imoye_checkin_shares_delete on public.imoye_checkin_shares;
create policy imoye_checkin_shares_delete on public.imoye_checkin_shares for delete using (public.imoye_is_parent(learner_id));

drop policy if exists imoye_checkin_caregivers_select on public.imoye_checkin_caregivers;
create policy imoye_checkin_caregivers_select on public.imoye_checkin_caregivers for select using (public.imoye_role(learner_id) is not null);
drop policy if exists imoye_checkin_caregivers_insert on public.imoye_checkin_caregivers;
create policy imoye_checkin_caregivers_insert on public.imoye_checkin_caregivers for insert
  with check (allowed_by = auth.uid() and public.imoye_is_parent(learner_id));
drop policy if exists imoye_checkin_caregivers_delete on public.imoye_checkin_caregivers;
create policy imoye_checkin_caregivers_delete on public.imoye_checkin_caregivers for delete using (public.imoye_is_parent(learner_id));

revoke all on public.imoye_checkins, public.imoye_checkin_shares, public.imoye_checkin_caregivers from public, anon, authenticated;
grant select, insert, delete on public.imoye_checkin_caregivers to authenticated;
grant select, insert on public.imoye_checkins to authenticated;
grant select, insert, delete on public.imoye_checkin_shares to authenticated;

-- A check-in: note it in the audit log and tell the parents. The teachers are
-- not told about each other's.
create or replace function public.anda_for_imoye_on_checkin()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.imoye_audit(new.learner_id, 'checkins_submitted', jsonb_build_object('id', new.id, 'view', new.view, 'period', new.period));
  perform public.imoye_notify(new.learner_id, 'checkins', new.id, public.imoye_parent_ids(new.learner_id));
  return new;
end;
$$;
drop trigger if exists imoye_checkins_record on public.imoye_checkins;
create trigger imoye_checkins_record after insert on public.imoye_checkins for each row execute function public.anda_for_imoye_on_checkin();

-- Sharing or closing a week is an access change, so it is audited too.
create or replace function public.anda_for_imoye_on_checkin_share()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    perform public.imoye_audit(new.learner_id, 'checkin_week_shared', jsonb_build_object('week_start', new.week_start));
    return new;
  end if;
  perform public.imoye_audit(old.learner_id, 'checkin_week_closed', jsonb_build_object('week_start', old.week_start));
  return old;
end;
$$;
drop trigger if exists imoye_checkin_shares_audit on public.imoye_checkin_shares;
create trigger imoye_checkin_shares_audit after insert or delete on public.imoye_checkin_shares for each row execute function public.anda_for_imoye_on_checkin_share();

-- So is letting the caregiver take part, or ending that.
create or replace function public.anda_for_imoye_on_checkin_caregivers()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    perform public.imoye_audit(new.learner_id, 'checkin_caregiver_allowed', '{}'::jsonb);
    return new;
  end if;
  perform public.imoye_audit(old.learner_id, 'checkin_caregiver_stopped', '{}'::jsonb);
  return old;
end;
$$;
drop trigger if exists imoye_checkin_caregivers_audit on public.imoye_checkin_caregivers;
create trigger imoye_checkin_caregivers_audit after insert or delete on public.imoye_checkin_caregivers for each row execute function public.anda_for_imoye_on_checkin_caregivers();

revoke all on function public.anda_for_imoye_on_checkin(), public.anda_for_imoye_on_checkin_share(), public.anda_for_imoye_on_checkin_caregivers() from public, anon, authenticated;
revoke all on function public.anda_for_imoye_checkin_view(uuid), public.anda_for_imoye_week_shared(uuid, date), public.anda_for_imoye_checkin_ratings_ok(jsonb) from public, anon;
grant execute on function public.anda_for_imoye_checkin_view(uuid), public.anda_for_imoye_week_shared(uuid, date), public.anda_for_imoye_checkin_ratings_ok(jsonb) to authenticated;
