-- 079: a curriculum for a learner in IMOYE. ANDA keeps it and a parent loads it
-- (from /imoye/plan on the website, as a spreadsheet saved as CSV); the IMOYE app
-- shows it, and a parent chooses there which one the learner follows.
--
--   imoye_curricula          one loaded curriculum: a name, a year group, where it came from
--   imoye_curriculum_items   its lines: subject, topic, and if known the term and the week
--
-- A week is a week of the learner's programme: week 1 is the week the programme
-- starts in (imoye_learners.programme_start). The app works out "this week" from it.
--
-- Each curriculum belongs to one learner. The whole team reads it; only parents
-- load, choose or remove one, through the three functions below, and each of
-- those writes a line in the IMOYE audit trail. Nobody can write the tables
-- directly. A shared library (one curriculum offered to many learners) is not
-- built: it would be rows with no learner, which needs its own access rules and
-- a check on what published curricula may be stored.
--
-- The functions are named anda_for_imoye_* (not imoye_*) on purpose: running
-- scripts/070 again takes access away from every function called imoye_*.
-- Safe to run twice.

create table if not exists public.imoye_curricula (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references public.learner_profiles(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 120),
  year_group text check (length(year_group) <= 60),
  source text check (length(source) <= 200),
  chosen_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles(id) on delete set null
);
create unique index if not exists imoye_curricula_name on public.imoye_curricula (learner_id, lower(name));
create unique index if not exists imoye_curricula_one_chosen on public.imoye_curricula (learner_id) where chosen_at is not null;

create table if not exists public.imoye_curriculum_items (
  id uuid primary key default gen_random_uuid(),
  curriculum_id uuid not null references public.imoye_curricula(id) on delete cascade,
  learner_id uuid not null references public.learner_profiles(id) on delete cascade,
  subject text not null check (length(trim(subject)) between 1 and 80),
  term text check (length(term) <= 40),
  week integer check (week between 1 and 60),
  code text check (length(code) <= 20),
  title text not null check (length(trim(title)) between 1 and 200),
  body text not null default '' check (length(body) <= 4000),
  sort_order integer not null default 0
);
create index if not exists imoye_curriculum_items_curriculum on public.imoye_curriculum_items (curriculum_id, sort_order);
create index if not exists imoye_curriculum_items_learner on public.imoye_curriculum_items (learner_id);

alter table public.imoye_curricula enable row level security;
alter table public.imoye_curriculum_items enable row level security;

drop policy if exists imoye_curricula_select on public.imoye_curricula;
create policy imoye_curricula_select on public.imoye_curricula for select using (public.imoye_role(learner_id) is not null);
drop policy if exists imoye_curriculum_items_select on public.imoye_curriculum_items;
create policy imoye_curriculum_items_select on public.imoye_curriculum_items for select using (public.imoye_role(learner_id) is not null);

revoke all on public.imoye_curricula, public.imoye_curriculum_items from public, anon, authenticated;
grant select on public.imoye_curricula, public.imoye_curriculum_items to authenticated;

-- A parent chooses the curriculum the learner follows. Its name is also written
-- to the learner's details, where the app has always shown a curriculum name.
create or replace function public.anda_for_imoye_choose_curriculum(p_learner uuid, p_curriculum uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_name text;
begin
  if not public.imoye_is_parent(p_learner) then
    raise exception 'Only a parent on this learner''s team can choose the curriculum.';
  end if;
  select name into v_name from public.imoye_curricula where id = p_curriculum and learner_id = p_learner;
  if v_name is null then
    raise exception 'That curriculum is not one of this learner''s.';
  end if;
  update public.imoye_curricula set chosen_at = null where learner_id = p_learner and chosen_at is not null and id <> p_curriculum;
  update public.imoye_curricula set chosen_at = now() where id = p_curriculum and chosen_at is null;
  update public.imoye_learners set curriculum = v_name where learner_id = p_learner;
  perform public.imoye_audit(p_learner, 'curriculum_chosen', jsonb_build_object('name', v_name));
end;
$$;

-- Load a curriculum. p = { "name", "year_group", "source",
--   "items": [{ "subject", "title", "term", "week", "code", "body" }] }
-- Parents only (checked first). A line with no subject or no topic is left out.
-- The first curriculum loaded for a learner is chosen straight away.
create or replace function public.anda_for_imoye_import_curriculum(p_learner uuid, p jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_name text := trim(coalesce(p->>'name', ''));
  v_id uuid;
  v_items integer;
  v_chosen boolean := false;
begin
  if not public.imoye_is_parent(p_learner) then
    raise exception 'Only a parent on this learner''s team can load a curriculum.';
  end if;
  if v_name = '' then
    raise exception 'Give the curriculum a name.';
  end if;
  if jsonb_typeof(coalesce(p->'items', 'null'::jsonb)) <> 'array' or jsonb_array_length(p->'items') = 0 then
    raise exception 'The file has no curriculum lines.';
  end if;
  if jsonb_array_length(p->'items') > 2000 then
    raise exception 'That is more than 2,000 lines. Split it into smaller curricula.';
  end if;
  if exists (select 1 from public.imoye_curricula where learner_id = p_learner and lower(name) = lower(v_name)) then
    raise exception 'A curriculum called "%" is already loaded. Remove it first, or give this one another name.', v_name;
  end if;

  insert into public.imoye_curricula (learner_id, name, year_group, source, created_by)
  values (p_learner, v_name, nullif(trim(coalesce(p->>'year_group', '')), ''), nullif(trim(coalesce(p->>'source', '')), ''), auth.uid())
  returning id into v_id;

  insert into public.imoye_curriculum_items (curriculum_id, learner_id, subject, term, week, code, title, body, sort_order)
  select v_id, p_learner, trim(x.i->>'subject'), nullif(trim(coalesce(x.i->>'term', '')), ''),
         case when (x.i->>'week') ~ '^[0-9]{1,2}$' and (x.i->>'week')::integer between 1 and 60 then (x.i->>'week')::integer end,
         nullif(trim(coalesce(x.i->>'code', '')), ''), trim(x.i->>'title'), coalesce(x.i->>'body', ''), x.n
  from jsonb_array_elements(p->'items') with ordinality x(i, n)
  where trim(coalesce(x.i->>'subject', '')) <> '' and trim(coalesce(x.i->>'title', '')) <> '';
  get diagnostics v_items = row_count;
  if v_items = 0 then
    raise exception 'No line had both a subject and a topic.';
  end if;

  if not exists (select 1 from public.imoye_curricula where learner_id = p_learner and chosen_at is not null) then
    perform public.anda_for_imoye_choose_curriculum(p_learner, v_id);
    v_chosen := true;
  end if;
  perform public.imoye_audit(p_learner, 'curriculum_loaded', jsonb_build_object('name', v_name, 'items_added', v_items));
  return jsonb_build_object('id', v_id, 'items_added', v_items, 'chosen', v_chosen);
end;
$$;

-- Remove a curriculum and its lines. The name in the learner's details is left as it is.
create or replace function public.anda_for_imoye_remove_curriculum(p_learner uuid, p_curriculum uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_name text;
begin
  if not public.imoye_is_parent(p_learner) then
    raise exception 'Only a parent on this learner''s team can remove a curriculum.';
  end if;
  delete from public.imoye_curricula where id = p_curriculum and learner_id = p_learner returning name into v_name;
  if v_name is null then
    raise exception 'That curriculum is not one of this learner''s.';
  end if;
  perform public.imoye_audit(p_learner, 'curriculum_removed', jsonb_build_object('name', v_name));
end;
$$;

revoke all on function public.anda_for_imoye_choose_curriculum(uuid, uuid), public.anda_for_imoye_import_curriculum(uuid, jsonb),
  public.anda_for_imoye_remove_curriculum(uuid, uuid) from public, anon, authenticated;
grant execute on function public.anda_for_imoye_choose_curriculum(uuid, uuid), public.anda_for_imoye_import_curriculum(uuid, jsonb),
  public.anda_for_imoye_remove_curriculum(uuid, uuid) to authenticated;
