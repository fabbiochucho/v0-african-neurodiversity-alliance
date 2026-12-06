-- Access checks for scripts/079 (a learner's curriculum in IMOYE).
-- Any failure raises 'FAIL: ...' and stops the run.
-- a1 = a parent, a2 = a class teacher on the team, a3 = an outsider, b1 = a parent of another learner.
\set ON_ERROR_STOP on

drop schema if exists cur_t cascade;
create schema cur_t;
grant usage on schema cur_t to anon, authenticated;
create function cur_t.id(p text) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-0000007900' || p)::uuid $$;
create function cur_t.login(p text) returns void language sql as $$
  select set_config('role', 'authenticated', false),
         set_config('request.jwt.claims', json_build_object('sub', cur_t.id(p), 'role', 'authenticated', 'email', 'cur' || p || '@imoye.example.invalid')::text, false);
$$;
create function cur_t.logout() returns void language sql as $$
  select set_config('request.jwt.claims', '{"role":"service_role"}', false), set_config('role', 'none', false);
$$;
create function cur_t.ok(p_cond boolean, p_msg text) returns void language plpgsql as $$
begin
  if p_cond is not true then raise exception 'FAIL: %', p_msg; end if;
end;
$$;
-- The statement must raise an exception of ours (P0001) or be refused by a grant or policy (42501).
create function cur_t.refused(p_sql text, p_msg text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when raise_exception or insufficient_privilege then return;
  end;
  raise exception 'FAIL: % was allowed', p_msg;
end;
$$;
create function cur_t.file(p_name text) returns jsonb language sql immutable as $$
  select jsonb_build_object('name', p_name, 'year_group', 'Year 2', 'items', '[
    {"subject":"Maths","title":"Count to 20","week":"1","term":"Term 1","code":"M1","body":"With objects"},
    {"subject":"Maths","title":"Add within 10","week":"2"},
    {"subject":"English","title":"Letter sounds","week":"99"},
    {"subject":"","title":"No subject"},
    {"subject":"English","title":" "}]'::jsonb)
$$;
grant execute on all functions in schema cur_t to anon, authenticated;

insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data)
select cur_t.id(u), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'cur' || u || '@imoye.example.invalid',
       '{"first_name":"CI","last_name":"curriculum"}'::jsonb
from unnest(array['a1', 'a2', 'a3', 'b1']) u;
insert into public.learner_profiles (id, user_id, name) values (cur_t.id('01'), cur_t.id('a1'), 'Learner C'), (cur_t.id('02'), cur_t.id('b1'), 'Learner D');

select cur_t.login('b1');
insert into public.imoye_learners (learner_id) values (cur_t.id('02'));
select cur_t.login('a1');
insert into public.imoye_learners (learner_id) values (cur_t.id('01'));
select public.imoye_invite(cur_t.id('01'), 'cura2@imoye.example.invalid', 'class_teacher');
select cur_t.login('a2');
select public.accept_support_team_invite((select id from public.support_team_members where learner_id = cur_t.id('01')));

-- A teacher cannot load a curriculum.
select cur_t.refused($$select public.anda_for_imoye_import_curriculum(cur_t.id('01'), cur_t.file('By a teacher'))$$, 'a teacher loading a curriculum');

-- The parent loads one: three lines kept, two left out, a week out of range kept without its week. The first one is chosen.
select cur_t.login('a1');
do $$
declare j jsonb := public.anda_for_imoye_import_curriculum(cur_t.id('01'), cur_t.file('National Year 2'));
begin
  perform cur_t.ok(j->>'items_added' = '3' and j->>'chosen' = 'true', 'the first load adds three lines and is chosen, got ' || j::text);
  perform cur_t.ok((select week from public.imoye_curriculum_items where title = 'Letter sounds' and learner_id = cur_t.id('01')) is null, 'a week out of range is left empty');
  perform cur_t.ok((select curriculum from public.imoye_learners where learner_id = cur_t.id('01')) = 'National Year 2', 'the chosen name is written to the learner''s details');
end $$;
select cur_t.refused($$select public.anda_for_imoye_import_curriculum(cur_t.id('01'), cur_t.file('national year 2'))$$, 'loading the same name twice');
select cur_t.refused($$select public.anda_for_imoye_import_curriculum(cur_t.id('01'), '{"name":"Empty","items":[]}'::jsonb)$$, 'loading a curriculum with no lines');
select cur_t.refused($$select public.anda_for_imoye_import_curriculum(cur_t.id('02'), cur_t.file('For another family'))$$, 'loading a curriculum for another family''s learner');

-- A second one is not chosen until the parent chooses it; only one is chosen at a time.
do $$
declare j jsonb := public.anda_for_imoye_import_curriculum(cur_t.id('01'), cur_t.file('British Year 2'));
begin
  perform cur_t.ok(j->>'chosen' = 'false', 'a second curriculum is not chosen by itself');
  perform public.anda_for_imoye_choose_curriculum(cur_t.id('01'), (j->>'id')::uuid);
end $$;
select cur_t.ok((select string_agg(name, ',') from public.imoye_curricula where learner_id = cur_t.id('01') and chosen_at is not null) = 'British Year 2', 'choosing one unchooses the other');
select cur_t.ok((select curriculum from public.imoye_learners where learner_id = cur_t.id('01')) = 'British Year 2', 'and the learner''s details follow');

-- Nobody writes the tables directly, the parent included.
select cur_t.refused($$insert into public.imoye_curricula (learner_id, name) values (cur_t.id('01'), 'By hand')$$, 'a parent inserting a curriculum by hand');
select cur_t.refused($$update public.imoye_curriculum_items set title = 'CHANGED' where learner_id = cur_t.id('01')$$, 'a parent changing a line by hand');
select cur_t.refused($$delete from public.imoye_curricula where learner_id = cur_t.id('01')$$, 'a parent deleting a curriculum by hand');

-- The teacher reads everything and changes nothing.
select cur_t.login('a2');
select cur_t.ok((select count(*) from public.imoye_curricula where learner_id = cur_t.id('01')) = 2 and (select count(*) from public.imoye_curriculum_items where learner_id = cur_t.id('01')) = 6, 'the teacher reads both curricula');
select cur_t.refused($$select public.anda_for_imoye_choose_curriculum(cur_t.id('01'), (select id from public.imoye_curricula where name = 'National Year 2' and learner_id = cur_t.id('01')))$$, 'a teacher choosing the curriculum');
select cur_t.refused($$select public.anda_for_imoye_remove_curriculum(cur_t.id('01'), (select id from public.imoye_curricula where name = 'National Year 2' and learner_id = cur_t.id('01')))$$, 'a teacher removing a curriculum');

-- An outsider and another family see nothing, and cannot choose or remove.
select cur_t.login('a3');
select cur_t.ok((select count(*) from public.imoye_curricula) = 0 and (select count(*) from public.imoye_curriculum_items) = 0, 'an outsider sees no curriculum');
select cur_t.login('b1');
select cur_t.ok((select count(*) from public.imoye_curricula) = 0 and (select count(*) from public.imoye_curriculum_items) = 0, 'another family sees no curriculum');
select cur_t.logout();
select id as national from public.imoye_curricula where name = 'National Year 2' and learner_id = cur_t.id('01') \gset
select cur_t.login('b1');
select cur_t.refused(format('select public.anda_for_imoye_choose_curriculum(cur_t.id(''02''), %L)', :'national'), 'another family choosing this learner''s curriculum for their own');
select cur_t.refused(format('select public.anda_for_imoye_remove_curriculum(cur_t.id(''02''), %L)', :'national'), 'another family removing this learner''s curriculum');
select cur_t.logout();
set role anon;
select cur_t.refused($$select count(*) from public.imoye_curricula$$, 'a signed-out visitor reading curricula');
reset role;

-- The parent removes one; its lines go with it, and everything is in the audit trail.
select cur_t.login('a1');
select public.anda_for_imoye_remove_curriculum(cur_t.id('01'), (select id from public.imoye_curricula where name = 'National Year 2' and learner_id = cur_t.id('01')));
select cur_t.logout();
select cur_t.ok((select count(*) from public.imoye_curriculum_items where learner_id = cur_t.id('01')) = 3, 'removing a curriculum removes its lines');
select cur_t.ok((select count(*) from public.imoye_audit_log where learner_id = cur_t.id('01') and action = 'curriculum_loaded') = 2, 'both loads are recorded');
select cur_t.ok((select count(*) from public.imoye_audit_log where learner_id = cur_t.id('01') and action = 'curriculum_chosen') = 2, 'both choices are recorded');
select cur_t.ok((select count(*) from public.imoye_audit_log where learner_id = cur_t.id('01') and action = 'curriculum_removed') = 1, 'the removal is recorded');

-- Erasing a learner removes their curricula.
delete from public.learner_profiles where id in (cur_t.id('01'), cur_t.id('02'));
select cur_t.ok((select count(*) from public.imoye_curricula where learner_id = cur_t.id('01')) = 0, 'deleting a learner removes their curricula');
delete from auth.users where id in (select cur_t.id(u) from unnest(array['a1', 'a2', 'a3', 'b1']) u);
delete from public.imoye_audit_log where learner_id in (cur_t.id('01'), cur_t.id('02'));
drop schema cur_t cascade;
\echo 'IMOYE curriculum checks passed.'
