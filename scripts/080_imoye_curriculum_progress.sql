-- 080: three additions to the IMOYE curriculum (scripts/079). Run 079 first.
--
--   1. A daily-report activity can name the curriculum topic it worked on
--      (imoye_report_activities.curriculum_item_id).
--   2. A topic can be marked as covered (imoye_curriculum_covered).
--   3. A shared library: curricula ANDA staff publish once, which a parent
--      copies to their own learner (imoye_library_curricula, imoye_library_items).
--
-- The library holds no learner's data. Only ANDA staff publish to it, from the
-- admin panel (/admin/curricula), which calls anda_for_imoye_publish_library
-- with the service role; nobody signed in to the app or the website can write it.
-- Anyone on an IMOYE team reads it. Publish only what ANDA is free to share:
-- every library curriculum must say where it came from.
--
-- This file replaces imoye_submit_daily_report (first made in scripts/070) so
-- that it stores the topic. If 070 is ever run again, run this file again after it.
-- New functions are named anda_for_imoye_* (not imoye_*): running 070 again
-- takes access away from every function called imoye_*.
-- Safe to run twice.

-- ---- 1. An activity names its topic ----------------------------------------------
alter table public.imoye_report_activities
  add column if not exists curriculum_item_id uuid references public.imoye_curriculum_items(id) on delete set null;
create index if not exists imoye_report_activities_topic_idx on public.imoye_report_activities (curriculum_item_id) where curriculum_item_id is not null;

-- A topic that is not this learner's (or was removed while the report waited on
-- a phone with no signal) is dropped from the activity; the report still saves.
create or replace function public.anda_for_imoye_activity_topic()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.curriculum_item_id is not null and not exists (
    select 1 from public.imoye_curriculum_items i where i.id = new.curriculum_item_id and i.learner_id = new.learner_id) then
    new.curriculum_item_id := null;
  end if;
  return new;
end;
$$;
drop trigger if exists imoye_report_activities_topic on public.imoye_report_activities;
create trigger imoye_report_activities_topic before insert on public.imoye_report_activities
  for each row execute function public.anda_for_imoye_activity_topic();

-- As in scripts/070, with the topic added. Runs as the caller, so the insert policies decide who may.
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

  insert into public.imoye_report_activities (id, report_id, learner_id, target_id, activity, assistance_code, note, curriculum_item_id)
  select (a ->> 'id')::uuid, v_id, v_learner, nullif(a ->> 'target_id', '')::uuid, a ->> 'activity', a ->> 'assistance_code', a ->> 'note',
         nullif(a ->> 'curriculum_item_id', '')::uuid
  from jsonb_array_elements(coalesce(p -> 'activities', '[]'::jsonb)) a;
  return true;
end;
$$;

-- ---- 2. Topics marked as covered --------------------------------------------------
create table if not exists public.imoye_curriculum_covered (
  item_id uuid primary key references public.imoye_curriculum_items(id) on delete cascade,
  learner_id uuid not null references public.learner_profiles(id) on delete cascade,
  covered_on date not null default current_date,
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists imoye_curriculum_covered_learner on public.imoye_curriculum_covered (learner_id);
alter table public.imoye_curriculum_covered enable row level security;
drop policy if exists imoye_curriculum_covered_select on public.imoye_curriculum_covered;
create policy imoye_curriculum_covered_select on public.imoye_curriculum_covered for select using (public.imoye_role(learner_id) is not null);
revoke all on public.imoye_curriculum_covered from public, anon, authenticated;
grant select on public.imoye_curriculum_covered to authenticated;

-- Parents and the two teachers mark a topic as covered, or take the mark away.
create or replace function public.anda_for_imoye_cover_topic(p_learner uuid, p_item uuid, p_covered boolean)
returns void language plpgsql security definer set search_path = public as $$
declare v_title text;
begin
  if coalesce(public.imoye_role(p_learner) in ('parent_admin', 'co_parent', 'support_teacher', 'class_teacher'), false) is not true then
    raise exception 'Only a parent or a teacher on this learner''s team can mark a topic as covered.';
  end if;
  select title into v_title from public.imoye_curriculum_items where id = p_item and learner_id = p_learner;
  if v_title is null then
    raise exception 'That topic is not in this learner''s curriculum.';
  end if;
  if p_covered then
    insert into public.imoye_curriculum_covered (item_id, learner_id, created_by) values (p_item, p_learner, auth.uid()) on conflict (item_id) do nothing;
  else
    delete from public.imoye_curriculum_covered where item_id = p_item;
  end if;
  perform public.imoye_audit(p_learner, case when p_covered then 'topic_covered' else 'topic_not_covered' end, jsonb_build_object('title', v_title));
end;
$$;

-- ---- 3. The shared library --------------------------------------------------------
create table if not exists public.imoye_library_curricula (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 120),
  year_group text check (length(year_group) <= 60),
  country text check (length(country) <= 60),
  source text not null check (length(trim(source)) between 1 and 200), -- where it came from, and that ANDA may share it
  published_by text, -- the staff member's email
  created_at timestamptz not null default now()
);
create unique index if not exists imoye_library_curricula_name on public.imoye_library_curricula (lower(name));

create table if not exists public.imoye_library_items (
  id uuid primary key default gen_random_uuid(),
  library_id uuid not null references public.imoye_library_curricula(id) on delete cascade,
  subject text not null check (length(trim(subject)) between 1 and 80),
  term text check (length(term) <= 40),
  week integer check (week between 1 and 60),
  code text check (length(code) <= 20),
  title text not null check (length(trim(title)) between 1 and 200),
  body text not null default '' check (length(body) <= 4000),
  sort_order integer not null default 0
);
create index if not exists imoye_library_items_library on public.imoye_library_items (library_id, sort_order);

alter table public.imoye_library_curricula enable row level security;
alter table public.imoye_library_items enable row level security;
-- Read by anyone with a role on some IMOYE learner's team; written by nobody but the functions below.
drop policy if exists imoye_library_curricula_select on public.imoye_library_curricula;
create policy imoye_library_curricula_select on public.imoye_library_curricula for select using (exists (select 1 from public.imoye_my_learners()));
drop policy if exists imoye_library_items_select on public.imoye_library_items;
create policy imoye_library_items_select on public.imoye_library_items for select using (exists (select 1 from public.imoye_my_learners()));
revoke all on public.imoye_library_curricula, public.imoye_library_items from public, anon, authenticated;
grant select on public.imoye_library_curricula, public.imoye_library_items to authenticated;

-- ANDA staff publish a curriculum to the library. Called by the admin panel with
-- the service role, after its own staff check. p is as for anda_for_imoye_import_curriculum,
-- plus "country"; "source" is required.
create or replace function public.anda_for_imoye_publish_library(p jsonb, p_by text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_name text := trim(coalesce(p->>'name', ''));
  v_source text := trim(coalesce(p->>'source', ''));
  v_id uuid;
  v_items integer;
begin
  if v_name = '' then raise exception 'Give the curriculum a name.'; end if;
  if v_source = '' then raise exception 'Say where the curriculum came from.'; end if;
  if jsonb_typeof(coalesce(p->'items', 'null'::jsonb)) <> 'array' or jsonb_array_length(p->'items') = 0 then
    raise exception 'The file has no curriculum lines.';
  end if;
  if jsonb_array_length(p->'items') > 2000 then
    raise exception 'That is more than 2,000 lines. Split it into smaller curricula.';
  end if;
  if exists (select 1 from public.imoye_library_curricula where lower(name) = lower(v_name)) then
    raise exception 'The library already has a curriculum called "%".', v_name;
  end if;
  insert into public.imoye_library_curricula (name, year_group, country, source, published_by)
  values (v_name, nullif(trim(coalesce(p->>'year_group', '')), ''), nullif(trim(coalesce(p->>'country', '')), ''), v_source, p_by)
  returning id into v_id;
  insert into public.imoye_library_items (library_id, subject, term, week, code, title, body, sort_order)
  select v_id, trim(x.i->>'subject'), nullif(trim(coalesce(x.i->>'term', '')), ''),
         case when (x.i->>'week') ~ '^[0-9]{1,2}$' and (x.i->>'week')::integer between 1 and 60 then (x.i->>'week')::integer end,
         nullif(trim(coalesce(x.i->>'code', '')), ''), trim(x.i->>'title'), coalesce(x.i->>'body', ''), x.n
  from jsonb_array_elements(p->'items') with ordinality x(i, n)
  where trim(coalesce(x.i->>'subject', '')) <> '' and trim(coalesce(x.i->>'title', '')) <> '';
  get diagnostics v_items = row_count;
  if v_items = 0 then raise exception 'No line had both a subject and a topic.'; end if;
  return jsonb_build_object('id', v_id, 'items_added', v_items);
end;
$$;

-- A parent copies a library curriculum to their learner. The copy is the
-- learner's own from then on: later changes to the library do not reach it.
create or replace function public.anda_for_imoye_use_library(p_learner uuid, p_library uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_p jsonb;
begin
  if not public.imoye_is_parent(p_learner) then
    raise exception 'Only a parent on this learner''s team can choose a curriculum from the library.';
  end if;
  select jsonb_build_object('name', c.name, 'year_group', c.year_group, 'source', left('ANDA library: ' || c.source, 200),
           'items', (select jsonb_agg(jsonb_build_object('subject', i.subject, 'title', i.title, 'term', i.term, 'week', i.week::text, 'code', i.code, 'body', i.body) order by i.sort_order)
                     from public.imoye_library_items i where i.library_id = c.id))
    into v_p from public.imoye_library_curricula c where c.id = p_library;
  if v_p is null then
    raise exception 'That curriculum is not in the library.';
  end if;
  return public.anda_for_imoye_import_curriculum(p_learner, v_p);
end;
$$;

revoke all on function public.anda_for_imoye_activity_topic(), public.anda_for_imoye_cover_topic(uuid, uuid, boolean),
  public.anda_for_imoye_publish_library(jsonb, text), public.anda_for_imoye_use_library(uuid, uuid) from public, anon, authenticated;
grant execute on function public.anda_for_imoye_cover_topic(uuid, uuid, boolean), public.anda_for_imoye_use_library(uuid, uuid) to authenticated;
grant execute on function public.anda_for_imoye_publish_library(jsonb, text) to service_role;
