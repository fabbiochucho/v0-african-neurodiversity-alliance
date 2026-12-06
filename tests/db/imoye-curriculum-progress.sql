-- Access checks for scripts/080 (topics in daily reports, covered topics, the shared library).
-- Any failure raises 'FAIL: ...' and stops the run.
-- a1 = a parent, a2 = a support teacher, a4 = a caregiver, a3 = an outsider, b1 = a parent of another learner.
\set ON_ERROR_STOP on

drop schema if exists curp_t cascade;
create schema curp_t;
grant usage on schema curp_t to anon, authenticated;
create function curp_t.id(p text) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-0000008000' || p)::uuid $$;
create function curp_t.login(p text) returns void language sql as $$
  select set_config('role', 'authenticated', false),
         set_config('request.jwt.claims', json_build_object('sub', curp_t.id(p), 'role', 'authenticated', 'email', 'curp' || p || '@imoye.example.invalid')::text, false);
$$;
create function curp_t.logout() returns void language sql as $$
  select set_config('request.jwt.claims', '{"role":"service_role"}', false), set_config('role', 'none', false);
$$;
create function curp_t.ok(p_cond boolean, p_msg text) returns void language plpgsql as $$
begin
  if p_cond is not true then raise exception 'FAIL: %', p_msg; end if;
end;
$$;
create function curp_t.refused(p_sql text, p_msg text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when raise_exception or insufficient_privilege then return;
  end;
  raise exception 'FAIL: % was allowed', p_msg;
end;
$$;
create function curp_t.file(p_name text) returns jsonb language sql immutable as $$
  select jsonb_build_object('name', p_name, 'year_group', 'Year 2', 'country', 'Nigeria', 'source', 'Written for this test', 'items', '[
    {"subject":"Maths","title":"Count to 20","week":"1"},
    {"subject":"English","title":"Letter sounds","week":"2"},
    {"subject":"","title":"No subject"}]'::jsonb)
$$;
grant execute on all functions in schema curp_t to anon, authenticated;

insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data)
select curp_t.id(u), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'curp' || u || '@imoye.example.invalid',
       '{"first_name":"CI","last_name":"curriculum"}'::jsonb
from unnest(array['a1', 'a2', 'a3', 'a4', 'b1']) u;
insert into public.learner_profiles (id, user_id, name) values (curp_t.id('01'), curp_t.id('a1'), 'Learner E'), (curp_t.id('02'), curp_t.id('b1'), 'Learner F');

select curp_t.login('b1');
insert into public.imoye_learners (learner_id) values (curp_t.id('02'));
select public.anda_for_imoye_import_curriculum(curp_t.id('02'), curp_t.file('Other family'));
select curp_t.login('a1');
insert into public.imoye_learners (learner_id) values (curp_t.id('01'));
select public.imoye_invite(curp_t.id('01'), 'curpa2@imoye.example.invalid', 'support_teacher');
select public.imoye_invite(curp_t.id('01'), 'curpa4@imoye.example.invalid', 'caregiver');
select curp_t.login('a2');
select public.accept_support_team_invite((select id from public.support_team_members where learner_id = curp_t.id('01') and imoye_role = 'support_teacher'));
select curp_t.login('a4');
select public.accept_support_team_invite((select id from public.support_team_members where learner_id = curp_t.id('01') and imoye_role = 'caregiver'));

-- ---- The library ----
-- Nobody signed in publishes to it or writes it, a parent included.
select curp_t.login('a1');
select curp_t.refused($$select public.anda_for_imoye_publish_library(curp_t.file('By a parent'), 'x')$$, 'a parent publishing to the library');
select curp_t.refused($$insert into public.imoye_library_curricula (name, source) values ('By hand', 'x')$$, 'a parent inserting a library curriculum by hand');
select curp_t.logout();
-- Staff (the service role) publish: two lines kept, one left out; a source is required; no name twice.
do $$
declare j jsonb := public.anda_for_imoye_publish_library(curp_t.file('Library Year 2'), 'staff@anda.example.invalid');
begin
  perform curp_t.ok(j->>'items_added' = '2', 'publishing keeps two lines, got ' || j::text);
end $$;
select curp_t.refused($$select public.anda_for_imoye_publish_library(curp_t.file('library year 2'), 'x')$$, 'publishing the same name twice');
select curp_t.refused($$select public.anda_for_imoye_publish_library(curp_t.file('No source') - 'source', 'x')$$, 'publishing with no source');
select id as lib from public.imoye_library_curricula where name = 'Library Year 2' \gset

-- People on an IMOYE team read it; an outsider and a signed-out visitor do not.
select curp_t.login('a2');
select curp_t.ok((select count(*) from public.imoye_library_curricula where name = 'Library Year 2') = 1 and (select count(*) from public.imoye_library_items where library_id = :'lib') = 2, 'a teacher on a team reads the library');
select curp_t.refused(format('select public.anda_for_imoye_use_library(curp_t.id(''01''), %L)', :'lib'), 'a teacher copying from the library');
select curp_t.login('a3');
select curp_t.ok((select count(*) from public.imoye_library_curricula) = 0 and (select count(*) from public.imoye_library_items) = 0, 'an outsider sees no library');
select curp_t.logout();
set role anon;
select curp_t.refused($$select count(*) from public.imoye_library_curricula$$, 'a signed-out visitor reading the library');
reset role;

-- A parent copies it to their own learner only; the copy is chosen (it is the first) and says where it came from.
select curp_t.login('a1');
select curp_t.refused(format('select public.anda_for_imoye_use_library(curp_t.id(''02''), %L)', :'lib'), 'copying from the library to another family''s learner');
select set_config('curp.copy', public.anda_for_imoye_use_library(curp_t.id('01'), :'lib')::text, false);
select curp_t.ok(current_setting('curp.copy')::jsonb->>'items_added' = '2' and current_setting('curp.copy')::jsonb->>'chosen' = 'true', 'the copy has both lines and is chosen');
select curp_t.ok((select source from public.imoye_curricula where learner_id = curp_t.id('01')) = 'ANDA library: Written for this test', 'the copy says where it came from');
select curp_t.refused(format('select public.anda_for_imoye_use_library(curp_t.id(''01''), %L)', :'lib'), 'copying the same curriculum twice');
select curp_t.logout();
select id as maths from public.imoye_curriculum_items where learner_id = curp_t.id('01') and title = 'Count to 20' \gset
select id as theirs from public.imoye_curriculum_items where learner_id = curp_t.id('02') and title = 'Count to 20' \gset

-- ---- A daily report names its topics ----
-- The teacher's own learner's topic is kept; another family's topic and one that does not exist are dropped, and the report still saves.
select curp_t.login('a2');
select curp_t.ok(public.imoye_submit_daily_report(jsonb_build_object('id', curp_t.id('d1'), 'learner_id', curp_t.id('01'), 'report_date', '2026-12-01', 'attendance', 'present',
  'activities', jsonb_build_array(
    jsonb_build_object('id', curp_t.id('c1'), 'activity', 'Counting beads', 'assistance_code', 'I', 'curriculum_item_id', :'maths'),
    jsonb_build_object('id', curp_t.id('c2'), 'activity', 'Not ours', 'assistance_code', 'I', 'curriculum_item_id', :'theirs'),
    jsonb_build_object('id', curp_t.id('c3'), 'activity', 'Gone', 'assistance_code', 'I', 'curriculum_item_id', curp_t.id('ff')),
    jsonb_build_object('id', curp_t.id('c4'), 'activity', 'No topic', 'assistance_code', 'I')))), 'the report with topics saves');
select curp_t.ok((select curriculum_item_id from public.imoye_report_activities where id = curp_t.id('c1')) = :'maths', 'the learner''s own topic is kept');
select curp_t.ok((select count(*) from public.imoye_report_activities where report_id = curp_t.id('d1') and curriculum_item_id is null) = 3, 'another family''s topic and a missing topic are dropped');

-- ---- Covered ----
-- A teacher marks and unmarks; a caregiver, an outsider and another family cannot; nobody writes the table by hand.
select public.anda_for_imoye_cover_topic(curp_t.id('01'), :'maths', true);
select public.anda_for_imoye_cover_topic(curp_t.id('01'), :'maths', true);
select curp_t.ok((select count(*) from public.imoye_curriculum_covered where learner_id = curp_t.id('01')) = 1, 'marking twice stores one mark');
select curp_t.refused(format('select public.anda_for_imoye_cover_topic(curp_t.id(''01''), %L, true)', :'theirs'), 'marking another learner''s topic under this learner');
select curp_t.refused(format('insert into public.imoye_curriculum_covered (item_id, learner_id) values (%L, curp_t.id(''01''))', :'theirs'), 'inserting a covered mark by hand');
select curp_t.refused($$delete from public.imoye_curriculum_covered$$, 'deleting covered marks by hand');
select curp_t.login('a4');
select curp_t.ok((select count(*) from public.imoye_curriculum_covered) = 1, 'a caregiver on the team sees the mark');
select curp_t.refused(format('select public.anda_for_imoye_cover_topic(curp_t.id(''01''), %L, false)', :'maths'), 'a caregiver unmarking a topic');
select curp_t.login('b1');
select curp_t.ok((select count(*) from public.imoye_curriculum_covered) = 0, 'another family sees no marks');
select curp_t.refused(format('select public.anda_for_imoye_cover_topic(curp_t.id(''01''), %L, false)', :'maths'), 'another family unmarking a topic');
select curp_t.refused(format('select public.anda_for_imoye_cover_topic(curp_t.id(''02''), %L, true)', :'maths'), 'another family marking this learner''s topic under their own');
select curp_t.login('a1');
select public.anda_for_imoye_cover_topic(curp_t.id('01'), :'maths', false);
select curp_t.logout();
select curp_t.ok((select count(*) from public.imoye_curriculum_covered where learner_id = curp_t.id('01')) = 0, 'a parent takes the mark away');
select curp_t.ok((select count(*) from public.imoye_audit_log where learner_id = curp_t.id('01') and action in ('topic_covered', 'topic_not_covered')) = 3, 'marks are in the audit trail');

-- Removing the learner's copy leaves the report and the library; the activity just loses its topic.
select curp_t.login('a1');
select public.anda_for_imoye_remove_curriculum(curp_t.id('01'), (select id from public.imoye_curricula where learner_id = curp_t.id('01')));
select curp_t.logout();
select curp_t.ok((select count(*) from public.imoye_report_activities where report_id = curp_t.id('d1')) = 4 and (select curriculum_item_id from public.imoye_report_activities where id = curp_t.id('c1')) is null, 'removing a curriculum keeps the report');
select curp_t.ok((select count(*) from public.imoye_library_items where library_id = :'lib') = 2, 'and leaves the library as it was');

delete from public.imoye_library_curricula where id = :'lib';
delete from public.learner_profiles where id in (curp_t.id('01'), curp_t.id('02'));
delete from auth.users where id in (select curp_t.id(u) from unnest(array['a1', 'a2', 'a3', 'a4', 'b1']) u);
delete from public.imoye_audit_log where learner_id in (curp_t.id('01'), curp_t.id('02'));
drop schema curp_t cascade;
\echo 'IMOYE curriculum progress checks passed.'
