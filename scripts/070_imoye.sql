-- IMOYE: the daily-learning record a learner's team keeps in the IMOYE phone app.
-- Safe to run more than once.
--
-- IMOYE uses ANDA's accounts (profiles), learners (learner_profiles: the owner is
-- the parent administrator) and team rows (support_team_members). Everything else
-- is in imoye_* tables. Access is its own: a person on a learner's IMOYE team
-- (support_team_members.imoye_role) gets the IMOYE record and nothing else in
-- ANDA unless the owner also gave them ANDA permissions.
--
-- Pilot: IMOYE access does not depend on the owner's plan. To make it follow the
-- plan later, add tier_allows(owner, 'pro') to imoye_role().
--
-- Rules enforced here, not in the app:
--   * access is per learner: every policy goes through imoye_role()
--   * the fee and parent-only notes are in their own table, parents only
--   * daily reports, class updates and parent checks are insert-only; a
--     correction is a new row pointing at the one it replaces
--   * teacher results (imoye_report_activities) and parent checks
--     (imoye_parent_verifications) are separate tables
--   * a target becomes 'mastered' only by a parent, and only after independent
--     results on at least two different days
--   * access changes and submissions go to an append-only audit log
--   * a row's id is made on the phone, so sending it twice stores it once

alter table public.support_team_members
  add column if not exists imoye_role text
  check (imoye_role in ('co_parent', 'class_teacher', 'support_teacher', 'caregiver'));

-- A learner is in IMOYE once their owner adds this row.
create table if not exists public.imoye_learners (
  learner_id uuid primary key references public.learner_profiles(id) on delete cascade,
  year_group text,
  curriculum text,
  programme_start date,
  programme_end date,
  schedule text,
  created_at timestamptz not null default now()
);

-- The one access check every policy uses: the caller's IMOYE role for this
-- learner, or null when they have none.
create or replace function public.imoye_role(p_learner uuid)
returns text language sql stable security definer set search_path = public as $$
  select case
    when not exists (select 1 from public.imoye_learners i where i.learner_id = p_learner) then null
    when exists (select 1 from public.learner_profiles l where l.id = p_learner and l.user_id = auth.uid()) then 'parent_admin'
    else (select m.imoye_role from public.support_team_members m
          where m.learner_id = p_learner and m.member_user_id = auth.uid() and m.status = 'active' limit 1)
  end;
$$;

create or replace function public.imoye_is_parent(p_learner uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.imoye_role(p_learner) in ('parent_admin', 'co_parent'), false);
$$;

-- Everyone on the learner's IMOYE team. Empty unless the caller is on it too.
create or replace function public.imoye_member_ids(p_learner uuid)
returns uuid[] language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(u), '{}') from (
    select l.user_id as u from public.learner_profiles l where l.id = p_learner
    union
    select m.member_user_id from public.support_team_members m
    where m.learner_id = p_learner and m.status = 'active' and m.imoye_role is not null and m.member_user_id is not null
  ) x where public.imoye_role(p_learner) is not null;
$$;

create or replace function public.imoye_parent_ids(p_learner uuid)
returns uuid[] language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(u), '{}') from (
    select l.user_id as u from public.learner_profiles l where l.id = p_learner
    union
    select m.member_user_id from public.support_team_members m
    where m.learner_id = p_learner and m.status = 'active' and m.imoye_role = 'co_parent' and m.member_user_id is not null
  ) x where public.imoye_role(p_learner) is not null;
$$;

-- Parents only: the support fee and private notes.
create table if not exists public.imoye_parent_private (
  learner_id uuid primary key references public.learner_profiles(id) on delete cascade,
  monthly_fee_ngn integer check (monthly_fee_ngn >= 0),
  parent_notes text,
  updated_at timestamptz not null default now()
);

-- ---- Learning ---------------------------------------------------------------------
create table if not exists public.imoye_domains (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references public.learner_profiles(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 80),
  sort_order integer not null default 0,
  unique (learner_id, name)
);

-- Author columns are set null when that person deletes their account: the
-- record stays with the family.
create table if not exists public.imoye_targets (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references public.learner_profiles(id) on delete cascade,
  domain_id uuid not null references public.imoye_domains(id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 200),
  status text not null default 'active' check (status in ('active', 'paused', 'mastered')),
  mastered_at timestamptz,
  mastered_by uuid references public.profiles(id) on delete set null,
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---- Records (insert-only) --------------------------------------------------------
create table if not exists public.imoye_daily_reports (
  id uuid primary key, -- made on the phone: the idempotency key
  learner_id uuid not null references public.learner_profiles(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  report_date date not null,
  attendance text not null check (attendance in ('present', 'late', 'left_early', 'absent')),
  start_time time,
  end_time time,
  taught text,
  showed text,
  notes text,
  next_priorities text,
  supersedes uuid unique references public.imoye_daily_reports(id) on delete cascade, -- the report this one corrects
  created_at timestamptz not null default now()
);
create index if not exists imoye_daily_reports_learner_idx on public.imoye_daily_reports (learner_id, report_date desc);

-- What the teacher reported for one activity. This is the teacher's result.
create table if not exists public.imoye_report_activities (
  id uuid primary key,
  report_id uuid not null references public.imoye_daily_reports(id) on delete cascade,
  learner_id uuid not null references public.learner_profiles(id) on delete cascade,
  target_id uuid references public.imoye_targets(id) on delete set null,
  activity text not null check (length(trim(activity)) between 1 and 300),
  assistance_code text not null check (assistance_code in ('I', 'V', 'G', 'M', 'P', 'NR', 'NA')),
  note text
);
create index if not exists imoye_report_activities_target_idx on public.imoye_report_activities (target_id);

-- The class teacher's weekly update, and classroom or home observations.
create table if not exists public.imoye_class_updates (
  id uuid primary key,
  learner_id uuid not null references public.learner_profiles(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  kind text not null check (kind in ('weekly_update', 'observation')),
  week_start date,
  subjects text,
  topics text,
  homework text,
  upcoming_assessments text,
  observation text,
  supersedes uuid unique references public.imoye_class_updates(id) on delete cascade,
  created_at timestamptz not null default now(),
  check ((kind = 'weekly_update' and week_start is not null) or (kind = 'observation' and length(trim(observation)) > 0))
);

-- A parent's own check of a skill. Never merged with the teacher's result.
create table if not exists public.imoye_parent_verifications (
  id uuid primary key,
  learner_id uuid not null references public.learner_profiles(id) on delete cascade,
  target_id uuid not null references public.imoye_targets(id) on delete cascade,
  verified_by uuid references public.profiles(id) on delete set null,
  verified_on date not null,
  assistance_code text not null check (assistance_code in ('I', 'V', 'G', 'M', 'P', 'NR', 'NA')),
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.imoye_evidence_files (
  id uuid primary key,
  learner_id uuid not null references public.learner_profiles(id) on delete cascade,
  report_id uuid references public.imoye_daily_reports(id) on delete cascade,
  storage_path text not null,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  check (storage_path like learner_id::text || '/%')
);

create table if not exists public.imoye_weekly_actions (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references public.learner_profiles(id) on delete cascade,
  week_start date not null,
  title text not null check (length(trim(title)) between 1 and 200),
  owner_user_id uuid references public.profiles(id) on delete set null,
  due_date date,
  status text not null default 'open' check (status in ('open', 'done', 'dropped')),
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---- Messages ---------------------------------------------------------------------
create table if not exists public.imoye_threads (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references public.learner_profiles(id) on delete cascade,
  kind text not null check (kind in ('direct', 'group')),
  title text,
  created_by uuid references public.profiles(id) on delete set null,
  approved_by uuid references public.profiles(id) on delete set null, -- a parent, for group chats
  approved_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.imoye_thread_members (
  thread_id uuid not null references public.imoye_threads(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  primary key (thread_id, user_id)
);

create table if not exists public.imoye_messages (
  id uuid primary key,
  thread_id uuid not null references public.imoye_threads(id) on delete cascade,
  sender_id uuid references public.profiles(id) on delete set null,
  body text not null check (length(trim(body)) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index if not exists imoye_messages_thread_idx on public.imoye_messages (thread_id, created_at);

-- In the thread, and still on the learner's team (removed people lose chat).
create or replace function public.imoye_in_thread(p_thread uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.imoye_thread_members tm join public.imoye_threads t on t.id = tm.thread_id
    where tm.thread_id = p_thread and tm.user_id = auth.uid() and public.imoye_role(t.learner_id) is not null
  );
$$;

create or replace function public.imoye_can_read_thread(p_thread uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.imoye_in_thread(p_thread)
    or exists (select 1 from public.imoye_threads t where t.id = p_thread and public.imoye_is_parent(t.learner_id));
$$;

-- ---- Notifications and audit ------------------------------------------------------
create table if not exists public.imoye_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  learner_id uuid not null references public.learner_profiles(id) on delete cascade,
  actor_id uuid,
  kind text not null,
  ref_id uuid,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  emailed_at timestamptz
);
create index if not exists imoye_notifications_user_idx on public.imoye_notifications (user_id, created_at desc);

-- learner_id has no foreign key so the trail of a removal survives the cascade.
create table if not exists public.imoye_audit_log (
  id bigint generated always as identity primary key,
  learner_id uuid not null,
  actor_id uuid,
  action text not null,
  detail jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists imoye_audit_log_learner_idx on public.imoye_audit_log (learner_id, created_at desc);

create or replace function public.imoye_notify(p_learner uuid, p_kind text, p_ref uuid, p_recipients uuid[])
returns void language sql security definer set search_path = public as $$
  insert into public.imoye_notifications (user_id, learner_id, actor_id, kind, ref_id)
  select distinct r, p_learner, auth.uid(), p_kind, p_ref
  from unnest(p_recipients) r
  where r is distinct from auth.uid();
$$;

create or replace function public.imoye_audit(p_learner uuid, p_action text, p_detail jsonb)
returns void language sql security definer set search_path = public as $$
  insert into public.imoye_audit_log (learner_id, actor_id, action, detail) values (p_learner, auth.uid(), p_action, p_detail);
$$;

-- Submissions: audit, and tell the rest of the team there is something new.
-- The kind is the table's name without "imoye_" (daily_reports, class_updates, ...).
create or replace function public.imoye_on_record()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_kind text := replace(tg_table_name, 'imoye_', '');
begin
  perform public.imoye_audit(new.learner_id, v_kind || '_submitted', jsonb_build_object('id', new.id));
  perform public.imoye_notify(new.learner_id, v_kind, new.id, public.imoye_member_ids(new.learner_id));
  return new;
end;
$$;

drop trigger if exists imoye_daily_reports_record on public.imoye_daily_reports;
create trigger imoye_daily_reports_record after insert on public.imoye_daily_reports for each row execute function public.imoye_on_record();
drop trigger if exists imoye_class_updates_record on public.imoye_class_updates;
create trigger imoye_class_updates_record after insert on public.imoye_class_updates for each row execute function public.imoye_on_record();
drop trigger if exists imoye_parent_verifications_record on public.imoye_parent_verifications;
create trigger imoye_parent_verifications_record after insert on public.imoye_parent_verifications for each row execute function public.imoye_on_record();

-- Team rows that carry an IMOYE role: invited, accepted, removed.
create or replace function public.imoye_on_team_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    if old.imoye_role is not null then
      perform public.imoye_audit(old.learner_id, 'access_removed', jsonb_build_object('email', old.invited_email, 'role', old.imoye_role));
    end if;
    return old;
  end if;
  if new.imoye_role is not null and (tg_op = 'INSERT' or old.imoye_role is null) then
    perform public.imoye_audit(new.learner_id, 'invite_created', jsonb_build_object('email', new.invited_email, 'role', new.imoye_role));
  elsif tg_op = 'UPDATE' and new.imoye_role is null and old.imoye_role is not null then
    perform public.imoye_audit(new.learner_id, 'access_removed', jsonb_build_object('email', old.invited_email, 'role', old.imoye_role));
  end if;
  if tg_op = 'UPDATE' and new.imoye_role is not null and new.status = 'active' and old.status <> 'active' then
    perform public.imoye_audit(new.learner_id, 'invite_accepted', jsonb_build_object('email', new.invited_email, 'role', new.imoye_role));
  end if;
  return new;
end;
$$;

drop trigger if exists imoye_team_audit on public.support_team_members;
create trigger imoye_team_audit after insert or update or delete on public.support_team_members
  for each row execute function public.imoye_on_team_change();

-- One unread "new message" notice per person per thread, not one per message.
create or replace function public.imoye_on_message()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_learner uuid;
begin
  select learner_id into v_learner from public.imoye_threads where id = new.thread_id;
  perform public.imoye_notify(v_learner, 'message', new.thread_id, array(
    select tm.user_id from public.imoye_thread_members tm
    where tm.thread_id = new.thread_id
      and not exists (select 1 from public.imoye_notifications n
                      where n.user_id = tm.user_id and n.kind = 'message' and n.ref_id = new.thread_id and n.read_at is null)
  ));
  return new;
end;
$$;

drop trigger if exists imoye_messages_notify on public.imoye_messages;
create trigger imoye_messages_notify after insert on public.imoye_messages for each row execute function public.imoye_on_message();

-- Mastery: a parent's decision, and never from one assessment. A finished
-- lesson does nothing here; only independent ('I') results count, from the
-- teacher's current reports or the parent's own checks, on two or more days.
create or replace function public.imoye_guard_mastery()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_days integer;
begin
  if new.status = 'mastered' and old.status is distinct from 'mastered' then
    if not public.imoye_is_parent(new.learner_id) then
      raise exception 'Only a parent can mark a target as mastered.';
    end if;
    select count(distinct d) into v_days from (
      select r.report_date as d
      from public.imoye_report_activities a join public.imoye_daily_reports r on r.id = a.report_id
      where a.target_id = new.id and a.assistance_code = 'I'
        and not exists (select 1 from public.imoye_daily_reports s where s.supersedes = r.id)
      union
      select v.verified_on from public.imoye_parent_verifications v
      where v.target_id = new.id and v.assistance_code = 'I'
    ) x;
    if v_days < 2 then
      raise exception 'Mastery needs independent results on at least two different days.';
    end if;
    new.mastered_at := now();
    new.mastered_by := auth.uid();
    perform public.imoye_audit(new.learner_id, 'target_mastered', jsonb_build_object('id', new.id));
  elsif new.status <> 'mastered' then
    new.mastered_at := null;
    new.mastered_by := null;
  end if;
  return new;
end;
$$;

drop trigger if exists imoye_targets_mastery on public.imoye_targets;
create trigger imoye_targets_mastery before update on public.imoye_targets
  for each row execute function public.imoye_guard_mastery();

-- ---- Functions the app calls ------------------------------------------------------

-- The learners the caller has an IMOYE role for. Team members get the name
-- and the IMOYE details only, never the rest of the ANDA learner profile.
create or replace function public.imoye_my_learners()
returns table (id uuid, user_id uuid, name text, year_group text, curriculum text, programme_start date, programme_end date, schedule text)
language sql stable security definer set search_path = public as $$
  select l.id, l.user_id, l.name, i.year_group, i.curriculum, i.programme_start, i.programme_end, i.schedule
  from public.imoye_learners i join public.learner_profiles l on l.id = i.learner_id
  where public.imoye_role(l.id) is not null
  order by i.created_at;
$$;

-- Invite someone to the IMOYE team (parent administrator only). A person
-- already on the learner's ANDA team keeps that row and gains the IMOYE role.
-- The row carries no ANDA permissions, so it opens nothing in ANDA.
create or replace function public.imoye_invite(p_learner uuid, p_email text, p_role text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_email text := lower(trim(p_email));
  v_id uuid;
begin
  if public.imoye_role(p_learner) is distinct from 'parent_admin' then
    raise exception 'Only the parent administrator can invite people.';
  end if;
  if p_role is null or p_role not in ('co_parent', 'class_teacher', 'support_teacher', 'caregiver') then
    raise exception 'Unknown role.';
  end if;
  if v_email = lower(auth.jwt() ->> 'email') then
    raise exception 'You cannot invite yourself.';
  end if;
  insert into public.support_team_members (learner_id, owner_id, learner_name, invited_email, role, imoye_role, invite_expires_at)
  select p_learner, auth.uid(), l.name, v_email,
         case p_role when 'co_parent' then 'parent' when 'caregiver' then 'caregiver' else 'teacher' end,
         p_role, now() + interval '14 days'
  from public.learner_profiles l where l.id = p_learner
  on conflict (learner_id, invited_email) do update
    set imoye_role = excluded.imoye_role,
        invite_expires_at = case when support_team_members.status = 'pending' then excluded.invite_expires_at
                                 else support_team_members.invite_expires_at end
  returning id into v_id;
  return v_id;
end;
$$;

-- Remove someone from the IMOYE team (parent administrator only). A row that
-- also carries ANDA permissions stays, without its IMOYE role.
create or replace function public.imoye_remove_member(p_member uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_learner uuid;
begin
  select learner_id into v_learner from public.support_team_members where id = p_member and imoye_role is not null;
  if v_learner is null or public.imoye_role(v_learner) is distinct from 'parent_admin' then
    raise exception 'Team member not found, or you are not the parent administrator.';
  end if;
  update public.support_team_members set imoye_role = null where id = p_member and permissions <> '{}';
  if not found then
    delete from public.support_team_members where id = p_member;
  end if;
end;
$$;

-- The team list. Names for everyone on the team; email addresses and pending
-- invites for parents only.
create or replace function public.imoye_team(p_learner uuid)
returns table (membership_id uuid, user_id uuid, first_name text, last_name text, role text, status text, invited_email text)
language sql stable security definer set search_path = public as $$
  select null::uuid, l.user_id, p.first_name, p.last_name, 'parent_admin', 'active', null::text
  from public.learner_profiles l join public.profiles p on p.id = l.user_id
  where l.id = p_learner and public.imoye_role(p_learner) is not null
  union all
  select m.id, m.member_user_id, p.first_name, p.last_name, m.imoye_role, m.status,
         case when public.imoye_is_parent(p_learner) then m.invited_email end
  from public.support_team_members m left join public.profiles p on p.id = m.member_user_id
  where m.learner_id = p_learner and m.imoye_role is not null and public.imoye_role(p_learner) is not null
    and (m.status = 'active' or public.imoye_is_parent(p_learner));
$$;

-- A daily report and its activities in one transaction. Sending the same
-- report twice (a retry after a dropped connection) stores it once.
-- Runs as the caller, so the insert policies below decide who may.
create or replace function public.imoye_submit_daily_report(p jsonb)
returns boolean language plpgsql set search_path = public as $$
declare
  v_id uuid := (p ->> 'id')::uuid;
  v_learner uuid := (p ->> 'learner_id')::uuid;
  v_rows integer;
begin
  insert into public.imoye_daily_reports (id, learner_id, author_id, report_date, attendance, start_time, end_time, taught, showed, notes, next_priorities, supersedes)
  values (v_id, v_learner, auth.uid(), (p ->> 'report_date')::date, p ->> 'attendance',
          nullif(p ->> 'start_time', '')::time, nullif(p ->> 'end_time', '')::time,
          p ->> 'taught', p ->> 'showed', p ->> 'notes', p ->> 'next_priorities', nullif(p ->> 'supersedes', '')::uuid)
  on conflict (id) do nothing;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    return false;
  end if;

  insert into public.imoye_report_activities (id, report_id, learner_id, target_id, activity, assistance_code, note)
  select (a ->> 'id')::uuid, v_id, v_learner, nullif(a ->> 'target_id', '')::uuid, a ->> 'activity', a ->> 'assistance_code', a ->> 'note'
  from jsonb_array_elements(coalesce(p -> 'activities', '[]'::jsonb)) a;
  return true;
end;
$$;

-- Start a chat. One-to-one chats open straight away; a group chat started by
-- anyone but a parent waits for a parent to approve it.
create or replace function public.imoye_start_thread(p_learner uuid, p_kind text, p_title text, p_members uuid[])
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_me uuid := auth.uid();
  v_ids uuid[];
  v_thread uuid;
  v_open boolean;
begin
  if public.imoye_role(p_learner) is null then
    raise exception 'You are not on this learner''s team.';
  end if;
  select array_agg(distinct x order by x) into v_ids from unnest(p_members || v_me) x;
  if not v_ids <@ public.imoye_member_ids(p_learner) then
    raise exception 'Everyone in a chat must be on this learner''s team.';
  end if;

  if p_kind = 'direct' then
    if array_length(v_ids, 1) <> 2 then
      raise exception 'A one-to-one chat has exactly two people.';
    end if;
    select t.id into v_thread from public.imoye_threads t
    where t.learner_id = p_learner and t.kind = 'direct'
      and (select array_agg(tm.user_id order by tm.user_id) from public.imoye_thread_members tm where tm.thread_id = t.id) = v_ids;
    if v_thread is not null then
      return v_thread;
    end if;
  elsif p_kind = 'group' then
    if array_length(v_ids, 1) < 3 then
      raise exception 'A group chat needs at least three people.';
    end if;
  else
    raise exception 'Unknown chat type.';
  end if;

  v_open := p_kind = 'direct' or public.imoye_is_parent(p_learner);
  insert into public.imoye_threads (learner_id, kind, title, created_by, approved_by, approved_at)
  values (p_learner, p_kind, nullif(trim(p_title), ''), v_me, case when v_open then v_me end, case when v_open then now() end)
  returning id into v_thread;
  insert into public.imoye_thread_members (thread_id, user_id) select v_thread, x from unnest(v_ids) x;

  if not v_open then
    perform public.imoye_notify(p_learner, 'group_chat_request', v_thread, public.imoye_parent_ids(p_learner));
  end if;
  return v_thread;
end;
$$;

create or replace function public.imoye_approve_thread(p_thread uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_learner uuid;
begin
  update public.imoye_threads set approved_by = auth.uid(), approved_at = now()
  where id = p_thread and approved_at is null and public.imoye_is_parent(learner_id)
  returning learner_id into v_learner;
  if v_learner is null then
    raise exception 'Chat not found, already approved, or you are not a parent of this learner.';
  end if;
  perform public.imoye_audit(v_learner, 'group_chat_approved', jsonb_build_object('id', p_thread));
end;
$$;

-- The learner a stored file belongs to, from its path. Null for any other shape of path.
create or replace function public.imoye_path_learner(p_name text)
returns uuid language sql immutable as $$
  select case when split_part(p_name, '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
              then split_part(p_name, '/', 1)::uuid end;
$$;

-- ---- Row level security -----------------------------------------------------------
alter table public.imoye_learners enable row level security;
alter table public.imoye_parent_private enable row level security;
alter table public.imoye_domains enable row level security;
alter table public.imoye_targets enable row level security;
alter table public.imoye_daily_reports enable row level security;
alter table public.imoye_report_activities enable row level security;
alter table public.imoye_class_updates enable row level security;
alter table public.imoye_parent_verifications enable row level security;
alter table public.imoye_evidence_files enable row level security;
alter table public.imoye_weekly_actions enable row level security;
alter table public.imoye_threads enable row level security;
alter table public.imoye_thread_members enable row level security;
alter table public.imoye_messages enable row level security;
alter table public.imoye_notifications enable row level security;
alter table public.imoye_audit_log enable row level security;

-- Dropped and re-created so the file can be run again.
do $$
declare r record;
begin
  for r in select policyname, tablename from pg_policies where schemaname = 'public' and tablename like 'imoye\_%' loop
    execute format('drop policy %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

-- Only the learner's owner turns IMOYE on. The owner check comes first so they
-- can read the row they have just created.
create policy imoye_learners_select on public.imoye_learners for select
  using (exists (select 1 from public.learner_profiles l where l.id = learner_id and l.user_id = auth.uid())
         or public.imoye_role(learner_id) is not null);
create policy imoye_learners_insert on public.imoye_learners for insert
  with check (exists (select 1 from public.learner_profiles l where l.id = learner_id and l.user_id = auth.uid()));
create policy imoye_learners_update on public.imoye_learners for update
  using (public.imoye_is_parent(learner_id)) with check (public.imoye_is_parent(learner_id));

create policy imoye_private_all on public.imoye_parent_private for all
  using (public.imoye_is_parent(learner_id)) with check (public.imoye_is_parent(learner_id));

create policy imoye_domains_select on public.imoye_domains for select using (public.imoye_role(learner_id) is not null);
create policy imoye_domains_write on public.imoye_domains for all
  using (public.imoye_is_parent(learner_id)) with check (public.imoye_is_parent(learner_id));

create policy imoye_targets_select on public.imoye_targets for select using (public.imoye_role(learner_id) is not null);
create policy imoye_targets_insert on public.imoye_targets for insert
  with check (
    created_by = auth.uid() and status = 'active'
    and public.imoye_role(learner_id) in ('parent_admin', 'co_parent', 'support_teacher')
    and exists (select 1 from public.imoye_domains d where d.id = domain_id and d.learner_id = imoye_targets.learner_id)
  );
create policy imoye_targets_update on public.imoye_targets for update
  using (public.imoye_is_parent(learner_id)) with check (public.imoye_is_parent(learner_id));

create policy imoye_reports_select on public.imoye_daily_reports for select using (public.imoye_role(learner_id) is not null);
create policy imoye_reports_insert on public.imoye_daily_reports for insert
  with check (
    author_id = auth.uid() and public.imoye_role(learner_id) = 'support_teacher'
    and (supersedes is null or exists (
      select 1 from public.imoye_daily_reports r
      where r.id = imoye_daily_reports.supersedes and r.author_id = auth.uid() and r.learner_id = imoye_daily_reports.learner_id))
  );

create policy imoye_activities_select on public.imoye_report_activities for select using (public.imoye_role(learner_id) is not null);
create policy imoye_activities_insert on public.imoye_report_activities for insert
  with check (
    exists (select 1 from public.imoye_daily_reports r
            where r.id = report_id and r.author_id = auth.uid() and r.learner_id = imoye_report_activities.learner_id)
    and (target_id is null or exists (
      select 1 from public.imoye_targets t where t.id = target_id and t.learner_id = imoye_report_activities.learner_id))
  );

create policy imoye_class_updates_select on public.imoye_class_updates for select using (public.imoye_role(learner_id) is not null);
create policy imoye_class_updates_insert on public.imoye_class_updates for insert
  with check (
    author_id = auth.uid()
    and ((kind = 'weekly_update' and public.imoye_role(learner_id) = 'class_teacher')
      or (kind = 'observation' and public.imoye_role(learner_id) in ('class_teacher', 'support_teacher', 'caregiver')))
    and (supersedes is null or exists (
      select 1 from public.imoye_class_updates c
      where c.id = imoye_class_updates.supersedes and c.author_id = auth.uid() and c.learner_id = imoye_class_updates.learner_id))
  );

create policy imoye_verifications_select on public.imoye_parent_verifications for select using (public.imoye_role(learner_id) is not null);
create policy imoye_verifications_insert on public.imoye_parent_verifications for insert
  with check (
    verified_by = auth.uid() and public.imoye_is_parent(learner_id)
    and exists (select 1 from public.imoye_targets t where t.id = target_id and t.learner_id = imoye_parent_verifications.learner_id)
  );

create policy imoye_evidence_select on public.imoye_evidence_files for select using (public.imoye_role(learner_id) is not null);
create policy imoye_evidence_insert on public.imoye_evidence_files for insert
  with check (uploaded_by = auth.uid() and public.imoye_role(learner_id) in ('parent_admin', 'co_parent', 'class_teacher', 'support_teacher'));

create policy imoye_actions_select on public.imoye_weekly_actions for select using (public.imoye_role(learner_id) is not null);
create policy imoye_actions_write on public.imoye_weekly_actions for all
  using (public.imoye_is_parent(learner_id))
  with check (public.imoye_is_parent(learner_id)
    and (owner_user_id is null or owner_user_id = any (public.imoye_member_ids(learner_id))));

-- Chats: read by the people in them and by the learner's parents, who can read
-- every chat about their child (the app tells everyone so). Only the people
-- in a chat can post in it.
create policy imoye_threads_select on public.imoye_threads for select using (public.imoye_can_read_thread(id));
create policy imoye_thread_members_select on public.imoye_thread_members for select using (public.imoye_can_read_thread(thread_id));
create policy imoye_messages_select on public.imoye_messages for select using (public.imoye_can_read_thread(thread_id));
create policy imoye_messages_insert on public.imoye_messages for insert
  with check (
    sender_id = auth.uid() and public.imoye_in_thread(thread_id)
    and exists (select 1 from public.imoye_threads t where t.id = thread_id and t.approved_at is not null)
  );

create policy imoye_notifications_select_own on public.imoye_notifications for select using (user_id = auth.uid());
create policy imoye_notifications_update_own on public.imoye_notifications for update using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy imoye_audit_select_parents on public.imoye_audit_log for select using (public.imoye_is_parent(learner_id));

-- ---- Grants: nothing for signed-out visitors, the least that works for the rest ----
revoke all on
  public.imoye_learners, public.imoye_parent_private, public.imoye_domains, public.imoye_targets,
  public.imoye_daily_reports, public.imoye_report_activities, public.imoye_class_updates,
  public.imoye_parent_verifications, public.imoye_evidence_files, public.imoye_weekly_actions,
  public.imoye_threads, public.imoye_thread_members, public.imoye_messages,
  public.imoye_notifications, public.imoye_audit_log
from anon, authenticated;

grant select, insert on public.imoye_learners to authenticated;
grant update (year_group, curriculum, programme_start, programme_end, schedule) on public.imoye_learners to authenticated;
grant select, insert, update on public.imoye_parent_private to authenticated;
grant select, insert, delete on public.imoye_domains to authenticated;
grant update (name, sort_order) on public.imoye_domains to authenticated;
grant select, insert on public.imoye_targets to authenticated;
grant update (title, status, domain_id) on public.imoye_targets to authenticated;
grant select, insert on public.imoye_daily_reports, public.imoye_report_activities, public.imoye_class_updates,
  public.imoye_parent_verifications, public.imoye_evidence_files, public.imoye_messages to authenticated;
grant select, insert, delete on public.imoye_weekly_actions to authenticated;
grant update (title, owner_user_id, due_date, status) on public.imoye_weekly_actions to authenticated;
grant select on public.imoye_threads, public.imoye_thread_members, public.imoye_audit_log to authenticated;
grant select on public.imoye_notifications to authenticated;
grant update (read_at) on public.imoye_notifications to authenticated;

-- Functions: none for signed-out visitors; signed-in people get only the ones
-- the app calls. imoye_notify and imoye_audit stay internal.
do $$
declare f regprocedure;
begin
  for f in
    select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname like 'imoye\_%'
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;

grant execute on function
  public.imoye_role(uuid), public.imoye_is_parent(uuid), public.imoye_member_ids(uuid), public.imoye_in_thread(uuid),
  public.imoye_can_read_thread(uuid), public.imoye_path_learner(text), public.imoye_my_learners(),
  public.imoye_invite(uuid, text, text), public.imoye_remove_member(uuid), public.imoye_team(uuid),
  public.imoye_submit_daily_report(jsonb), public.imoye_start_thread(uuid, text, text, uuid[]),
  public.imoye_approve_thread(uuid)
to authenticated;

-- ---- Evidence photos and PDFs: a private bucket -----------------------------------
-- Stored as <learner id>/<file id>.<ext>, read only through short-lived signed links.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('imoye-evidence', 'imoye-evidence', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

drop policy if exists imoye_evidence_read on storage.objects;
create policy imoye_evidence_read on storage.objects for select to authenticated
  using (bucket_id = 'imoye-evidence' and public.imoye_role(public.imoye_path_learner(name)) is not null);

drop policy if exists imoye_evidence_add on storage.objects;
create policy imoye_evidence_add on storage.objects for insert to authenticated
  with check (bucket_id = 'imoye-evidence'
    and public.imoye_role(public.imoye_path_learner(name)) in ('parent_admin', 'co_parent', 'class_teacher', 'support_teacher'));
-- No update or delete policy: evidence is not replaced or removed from the app.
