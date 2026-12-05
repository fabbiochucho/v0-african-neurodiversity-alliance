-- 075: a learner's written plan inside IMOYE, so the whole team reads one copy.
-- One table holds everything that used to live in the family's documents:
--   goal         the detail behind one learning target (success criterion, method,
--                starting point, steps and review dates); target_id says which
--   week         one week of the term plan (starts_on = its Monday)
--   guide        a section of guidance (profile, principles, timetable, curriculum)
--   review       a planned review (starts_on = its date)
--   past_report  a report written before the team used the app
-- The team reads; only parents add, change or remove, and each change by hand is
-- written to the IMOYE audit trail. A parent loads a whole plan in one go with
-- anda_for_imoye_import_plan (from /imoye/plan on the website). Loading again
-- never overwrites: anything already there is left as it is, so edits are kept.
-- Safe to run twice.
--
-- The function is named anda_for_imoye_* (not imoye_*) on purpose: running
-- scripts/070 again takes access away from every function called imoye_*.

create table if not exists public.imoye_plan_items (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references public.learner_profiles(id) on delete cascade,
  kind text not null check (kind in ('goal', 'week', 'guide', 'review', 'past_report')),
  target_id uuid references public.imoye_targets(id) on delete cascade,
  code text check (length(code) <= 20),
  title text not null check (length(trim(title)) between 1 and 200),
  starts_on date,
  body text not null default '' check (length(body) <= 40000),
  source text check (length(source) <= 120),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references public.profiles(id) on delete set null,
  check ((kind = 'goal') = (target_id is not null))
);
create index if not exists imoye_plan_items_learner on public.imoye_plan_items (learner_id, kind, sort_order);
create unique index if not exists imoye_plan_items_one_per_target on public.imoye_plan_items (target_id) where target_id is not null;

alter table public.imoye_plan_items enable row level security;

drop policy if exists imoye_plan_items_select on public.imoye_plan_items;
create policy imoye_plan_items_select on public.imoye_plan_items for select using (public.imoye_role(learner_id) is not null);
drop policy if exists imoye_plan_items_write on public.imoye_plan_items;
create policy imoye_plan_items_write on public.imoye_plan_items for all
  using (public.imoye_is_parent(learner_id))
  with check (
    public.imoye_is_parent(learner_id)
    and (target_id is null or exists (
      select 1 from public.imoye_targets t where t.id = target_id and t.learner_id = imoye_plan_items.learner_id))
  );

revoke all on public.imoye_plan_items from public, anon, authenticated;
grant select, insert, delete on public.imoye_plan_items to authenticated;
grant update (title, body, starts_on, code, sort_order) on public.imoye_plan_items to authenticated;

-- Who changed it and when; and a line in the audit trail for a change made by hand
-- (a whole-plan load writes one line of its own instead of one per item).
create or replace function public.anda_for_imoye_plan_changed()
returns trigger language plpgsql security definer set search_path = public as $$
declare r public.imoye_plan_items;
begin
  if tg_op = 'UPDATE' then
    new.updated_at := now();
    new.updated_by := auth.uid();
    r := new;
  else
    r := old;
  end if;
  -- No line when the learner is being deleted with everything they own.
  if exists (select 1 from public.learner_profiles where id = r.learner_id) then
    perform public.imoye_audit(r.learner_id, 'plan_' || lower(tg_op), jsonb_build_object('kind', r.kind, 'title', r.title));
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;
drop trigger if exists imoye_plan_items_changed on public.imoye_plan_items;
create trigger imoye_plan_items_changed before update or delete on public.imoye_plan_items
  for each row execute function public.anda_for_imoye_plan_changed();

-- Load a whole plan. p = { "domains": ["Literacy", ...],
--   "goals": [{ "domain", "title", "code", "body" }],
--   "items": [{ "kind", "title", "code", "starts_on", "body", "source" }] }
-- Parents only (checked first); everything it writes is for that one learner.
create or replace function public.anda_for_imoye_import_plan(p_learner uuid, p jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  g jsonb;
  v_domain uuid;
  v_target uuid;
  v_targets integer := 0;
  v_items integer := 0;
  v_n integer := 0;
  v_more integer;
begin
  if not public.imoye_is_parent(p_learner) then
    raise exception 'Only a parent on this learner''s team can load a plan.';
  end if;
  if jsonb_typeof(coalesce(p->'goals', '[]'::jsonb)) <> 'array' or jsonb_typeof(coalesce(p->'items', '[]'::jsonb)) <> 'array'
     or jsonb_typeof(coalesce(p->'domains', '[]'::jsonb)) <> 'array' then
    raise exception 'This is not an IMOYE plan file.';
  end if;

  insert into public.imoye_domains (learner_id, name, sort_order)
  select p_learner, trim(d.name), (select coalesce(max(sort_order), 0) from public.imoye_domains where learner_id = p_learner) + d.n
  from (
    select name, min(n) as n from (
      select x.name, x.n from jsonb_array_elements_text(coalesce(p->'domains', '[]'::jsonb)) with ordinality x(name, n)
      union all
      select y.g->>'domain', 1000 + y.n from jsonb_array_elements(coalesce(p->'goals', '[]'::jsonb)) with ordinality y(g, n)
    ) names where trim(coalesce(name, '')) <> '' group by name
  ) d
  where not exists (select 1 from public.imoye_domains e where e.learner_id = p_learner and lower(e.name) = lower(trim(d.name)));

  for g in select * from jsonb_array_elements(coalesce(p->'goals', '[]'::jsonb)) loop
    v_n := v_n + 1;
    select id into v_domain from public.imoye_domains where learner_id = p_learner and lower(name) = lower(trim(g->>'domain'));
    if v_domain is null then
      raise exception 'Goal % has no learning area.', v_n;
    end if;
    select id into v_target from public.imoye_targets where learner_id = p_learner and title = trim(g->>'title');
    if v_target is null then
      insert into public.imoye_targets (learner_id, domain_id, title, created_by)
      values (p_learner, v_domain, trim(g->>'title'), auth.uid()) returning id into v_target;
      v_targets := v_targets + 1;
    end if;
    insert into public.imoye_plan_items (learner_id, kind, target_id, code, title, body, source, sort_order)
    select p_learner, 'goal', v_target, g->>'code', trim(g->>'title'), coalesce(g->>'body', ''), g->>'source', v_n
    where not exists (select 1 from public.imoye_plan_items i where i.target_id = v_target);
    get diagnostics v_more = row_count;
    v_items := v_items + v_more;
  end loop;

  insert into public.imoye_plan_items (learner_id, kind, code, title, starts_on, body, source, sort_order)
  select p_learner, x.i->>'kind', x.i->>'code', trim(x.i->>'title'), nullif(x.i->>'starts_on', '')::date,
         coalesce(x.i->>'body', ''), x.i->>'source', x.n
  from jsonb_array_elements(coalesce(p->'items', '[]'::jsonb)) with ordinality x(i, n)
  where x.i->>'kind' in ('week', 'guide', 'review', 'past_report')
    and not exists (
      select 1 from public.imoye_plan_items e
      where e.learner_id = p_learner and e.kind = x.i->>'kind' and e.title = trim(x.i->>'title'));
  get diagnostics v_more = row_count;
  v_items := v_items + v_more;

  perform public.imoye_audit(p_learner, 'plan_loaded', jsonb_build_object('targets_added', v_targets, 'items_added', v_items));
  return jsonb_build_object('targets_added', v_targets, 'items_added', v_items);
end;
$$;

revoke all on function public.anda_for_imoye_plan_changed(), public.anda_for_imoye_import_plan(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.anda_for_imoye_import_plan(uuid, jsonb) to authenticated;
