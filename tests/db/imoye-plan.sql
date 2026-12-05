-- Access checks for scripts/075 (a learner's written plan in IMOYE).
-- Any failure raises 'FAIL: ...' and stops the run.
-- a1 = a parent, a2 = a class teacher on the team, a3 = an outsider.
\set ON_ERROR_STOP on

drop schema if exists plan_t cascade;
create schema plan_t;
grant usage on schema plan_t to authenticated;
create function plan_t.id(p text) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-0000004e00' || p)::uuid $$;
create function plan_t.login(p text) returns void language sql as $$
  select set_config('role', 'authenticated', false),
         set_config('request.jwt.claims', json_build_object('sub', plan_t.id(p), 'role', 'authenticated', 'email', 'plan' || p || '@imoye.example.invalid')::text, false);
$$;
create function plan_t.logout() returns void language sql as $$
  select set_config('request.jwt.claims', '{"role":"service_role"}', false), set_config('role', 'none', false);
$$;
create function plan_t.ok(p_cond boolean, p_msg text) returns void language plpgsql as $$
begin
  if p_cond is not true then raise exception 'FAIL: %', p_msg; end if;
end;
$$;
create function plan_t.file() returns jsonb language sql immutable as $$
  select '{"domains":["Literacy"],
    "goals":[{"domain":"Literacy","code":"L1","title":"L1 Letter sounds","body":"Success: 20 sounds"},
             {"domain":"Numeracy","code":"N1","title":"N1 Count to 10","body":"Success: 4 of 5"}],
    "items":[{"kind":"week","code":"1","title":"Week 1","starts_on":"2026-10-26","body":"Baseline"},
             {"kind":"guide","title":"Principles","body":"Least help first"},
             {"kind":"nonsense","title":"Skipped","body":""}]}'::jsonb
$$;
grant execute on all functions in schema plan_t to authenticated;

insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data)
select plan_t.id(u), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'plan' || u || '@imoye.example.invalid',
       '{"first_name":"CI","last_name":"plan"}'::jsonb
from unnest(array['a1', 'a2', 'a3']) u;
insert into public.learner_profiles (id, user_id, name) values (plan_t.id('01'), plan_t.id('a1'), 'Learner P');

select plan_t.login('a1');
insert into public.imoye_learners (learner_id) values (plan_t.id('01'));
select public.imoye_invite(plan_t.id('01'), 'plana2@imoye.example.invalid', 'class_teacher');
select plan_t.login('a2');
select public.accept_support_team_invite((select id from public.support_team_members where learner_id = plan_t.id('01')));

-- A teacher cannot load a plan or write one item.
do $$
begin
  begin
    perform public.anda_for_imoye_import_plan(plan_t.id('01'), plan_t.file());
    raise exception 'FAIL: a teacher loaded a plan';
  exception when raise_exception then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
  begin
    insert into public.imoye_plan_items (learner_id, kind, title) values (plan_t.id('01'), 'guide', 'By a teacher');
    raise exception 'FAIL: a teacher added a plan item';
  exception when insufficient_privilege then null;
  end;
end $$;

-- The parent loads it: two learning areas, two targets, four items; the unknown kind is skipped.
select plan_t.login('a1');
do $$
declare j jsonb := public.anda_for_imoye_import_plan(plan_t.id('01'), plan_t.file());
begin
  perform plan_t.ok(j->>'targets_added' = '2' and j->>'items_added' = '4', 'the first load adds two targets and four items, got ' || j::text);
  perform plan_t.ok((select count(*) from public.imoye_domains where learner_id = plan_t.id('01')) = 2, 'a learning area named only by a goal is added too');
end $$;

-- The parent improves a goal; loading the same file again changes nothing.
update public.imoye_plan_items set body = 'Success: 26 sounds' where learner_id = plan_t.id('01') and code = 'L1';
do $$
declare j jsonb := public.anda_for_imoye_import_plan(plan_t.id('01'), plan_t.file());
begin
  perform plan_t.ok(j->>'targets_added' = '0' and j->>'items_added' = '0', 'a second load adds nothing, got ' || j::text);
  perform plan_t.ok((select body from public.imoye_plan_items where learner_id = plan_t.id('01') and code = 'L1') = 'Success: 26 sounds', 'and keeps the parent''s edit');
  perform plan_t.ok((select updated_by from public.imoye_plan_items where learner_id = plan_t.id('01') and code = 'L1') = plan_t.id('a1'), 'the edit records who made it');
end $$;

-- A goal item must belong to a target.
do $$
begin
  begin
    insert into public.imoye_plan_items (learner_id, kind, title) values (plan_t.id('01'), 'goal', 'Goal with no target');
    raise exception 'FAIL: a goal item without a target was saved';
  exception when check_violation then null;
  end;
end $$;

-- The teacher reads everything and changes nothing.
select plan_t.login('a2');
select plan_t.ok((select count(*) from public.imoye_plan_items where learner_id = plan_t.id('01')) = 4, 'the teacher reads the whole plan');
update public.imoye_plan_items set body = 'CHANGED' where learner_id = plan_t.id('01');
delete from public.imoye_plan_items where learner_id = plan_t.id('01');
select plan_t.ok((select count(*) from public.imoye_plan_items where learner_id = plan_t.id('01') and body <> 'CHANGED') = 4, 'the teacher''s update and delete touch nothing');

-- An outsider sees nothing.
select plan_t.login('a3');
select plan_t.ok((select count(*) from public.imoye_plan_items) = 0, 'an outsider sees no plan');

-- The parent removes an item; the loads, the edit and the removal are in the audit trail.
select plan_t.login('a1');
delete from public.imoye_plan_items where learner_id = plan_t.id('01') and title = 'Principles';
select plan_t.logout();
select plan_t.ok((select count(*) from public.imoye_plan_items where learner_id = plan_t.id('01')) = 3, 'the parent removed one item');
select plan_t.ok((select count(*) from public.imoye_audit_log where learner_id = plan_t.id('01') and action = 'plan_loaded') = 2, 'both loads are recorded');
select plan_t.ok((select count(*) from public.imoye_audit_log where learner_id = plan_t.id('01') and action = 'plan_update') = 1, 'the edit is recorded');
select plan_t.ok((select count(*) from public.imoye_audit_log where learner_id = plan_t.id('01') and action = 'plan_delete') = 1, 'the removal is recorded');

delete from public.learner_profiles where id = plan_t.id('01');
delete from auth.users where id in (select plan_t.id(u) from unnest(array['a1', 'a2', 'a3']) u);
delete from public.imoye_audit_log where learner_id = plan_t.id('01');
drop schema plan_t cascade;
\echo 'IMOYE plan checks passed.'
