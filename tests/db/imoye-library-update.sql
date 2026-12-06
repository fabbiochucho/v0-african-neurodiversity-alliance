-- Access checks for scripts/083 (bringing a learner's copy of a library curriculum up to date).
-- Any failure raises 'FAIL: ...' and stops the run.
-- a1 = a parent, a2 = a support teacher, b1 = a parent of another learner.
\set ON_ERROR_STOP on

drop schema if exists libu_t cascade;
create schema libu_t;
grant usage on schema libu_t to anon, authenticated;
create function libu_t.id(p text) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-0000008300' || p)::uuid $$;
create function libu_t.login(p text) returns void language sql as $$
  select set_config('role', 'authenticated', false),
         set_config('request.jwt.claims', json_build_object('sub', libu_t.id(p), 'role', 'authenticated', 'email', 'libu' || p || '@imoye.example.invalid')::text, false);
$$;
create function libu_t.logout() returns void language sql as $$
  select set_config('request.jwt.claims', '{"role":"service_role"}', false), set_config('role', 'none', false);
$$;
create function libu_t.ok(p_cond boolean, p_msg text) returns void language plpgsql as $$
begin
  if p_cond is not true then raise exception 'FAIL: %', p_msg; end if;
end;
$$;
create function libu_t.refused(p_sql text, p_msg text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when raise_exception or insufficient_privilege then return;
  end;
  raise exception 'FAIL: % was allowed', p_msg;
end;
$$;
create function libu_t.file(p_items jsonb) returns jsonb language sql immutable as $$
  select jsonb_build_object('name', 'Library update test', 'year_group', 'Year 2', 'country', 'Nigeria', 'source', 'Written for this test', 'items', p_items)
$$;
grant execute on all functions in schema libu_t to anon, authenticated;

insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data)
select libu_t.id(u), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'libu' || u || '@imoye.example.invalid',
       '{"first_name":"CI","last_name":"library update"}'::jsonb
from unnest(array['a1', 'a2', 'b1']) u;
insert into public.learner_profiles (id, user_id, name) values (libu_t.id('01'), libu_t.id('a1'), 'Learner U'), (libu_t.id('02'), libu_t.id('b1'), 'Learner V');

select libu_t.login('b1');
insert into public.imoye_learners (learner_id) values (libu_t.id('02'));
select libu_t.login('a1');
insert into public.imoye_learners (learner_id) values (libu_t.id('01'));
select public.imoye_invite(libu_t.id('01'), 'libua2@imoye.example.invalid', 'support_teacher');
select libu_t.login('a2');
select public.accept_support_team_invite((select id from public.support_team_members where learner_id = libu_t.id('01') and imoye_role = 'support_teacher'));

-- Staff publish; the parent makes a copy and loads one of their own from a spreadsheet; the teacher marks both topics.
select libu_t.logout();
select public.anda_for_imoye_publish_library(libu_t.file('[
  {"subject":"Maths","title":"Count to 20","body":"old words"},
  {"subject":"English","title":"Letter sounds","body":"stays the same"}]'::jsonb), 'staff@anda.example.invalid');
select libu_t.login('a1');
select public.anda_for_imoye_use_library(libu_t.id('01'), (select id from public.imoye_library_curricula where name = 'Library update test'));
select public.anda_for_imoye_import_curriculum(libu_t.id('01'), jsonb_build_object('name', 'Our own', 'source', 'The school', 'items', '[{"subject":"Maths","title":"Count to 20"}]'::jsonb));
select id as copy from public.imoye_curricula where learner_id = libu_t.id('01') and name = 'Library update test' \gset
select id as own from public.imoye_curricula where learner_id = libu_t.id('01') and name = 'Our own' \gset
select id as maths from public.imoye_curriculum_items where curriculum_id = :'copy' and title = 'Count to 20' \gset
select id as english from public.imoye_curriculum_items where curriculum_id = :'copy' and title = 'Letter sounds' \gset
select libu_t.login('a2');
select public.anda_for_imoye_cover_topic(libu_t.id('01'), :'maths', true);
select public.anda_for_imoye_cover_topic(libu_t.id('01'), :'english', true);

-- Nothing has changed yet: an update does nothing.
select libu_t.login('a1');
select libu_t.ok(public.anda_for_imoye_update_from_library(libu_t.id('01'), :'copy') = '{"items_changed":0,"items_added":0}'::jsonb, 'an update with nothing new changes nothing');

-- Staff correct the library: new words and a week for one topic, one topic dropped, one added (twice in the file).
select libu_t.logout();
delete from public.imoye_library_curricula where name = 'Library update test';
select public.anda_for_imoye_publish_library(libu_t.file('[
  {"subject":"Maths","title":"Count to 20","week":"3","body":"new words"},
  {"subject":"Science","title":"Living things","body":"added"},
  {"subject":"science","title":"living things","body":"the same topic again"}]'::jsonb), 'staff@anda.example.invalid');

-- Only a parent of this learner, and only for a copy that came from the library.
select libu_t.login('a2');
select libu_t.refused(format('select public.anda_for_imoye_update_from_library(libu_t.id(''01''), %L)', :'copy'), 'a teacher updating from the library');
select libu_t.login('b1');
select libu_t.refused(format('select public.anda_for_imoye_update_from_library(libu_t.id(''01''), %L)', :'copy'), 'another family''s parent updating');
select libu_t.refused(format('select public.anda_for_imoye_update_from_library(libu_t.id(''02''), %L)', :'copy'), 'updating a curriculum through another learner');
select libu_t.login('a1');
select libu_t.refused(format('select public.anda_for_imoye_update_from_library(libu_t.id(''01''), %L)', :'own'), 'updating a curriculum that did not come from the library');
select libu_t.ok((select body from public.imoye_curriculum_items where id = :'maths') = 'old words', 'refused updates change nothing');

select libu_t.ok(public.anda_for_imoye_update_from_library(libu_t.id('01'), :'copy') = '{"items_changed":1,"items_added":1}'::jsonb, 'the update changes one topic and adds one');
select libu_t.ok((select body = 'new words' and week = 3 from public.imoye_curriculum_items where id = :'maths'), 'the same row has the new words and week');
select libu_t.ok((select count(*) from public.imoye_curriculum_items where curriculum_id = :'copy') = 3, 'the dropped topic stays and the added one is there once');
select libu_t.ok((select count(*) from public.imoye_curriculum_covered where item_id in (:'maths', :'english')) = 2, 'covered marks are kept');
select libu_t.ok((select body from public.imoye_curriculum_items where curriculum_id = :'own') = '', 'the family''s own curriculum is untouched');
select libu_t.ok(public.anda_for_imoye_update_from_library(libu_t.id('01'), :'copy') = '{"items_changed":0,"items_added":0}'::jsonb, 'updating twice changes nothing more');
select libu_t.logout();
select libu_t.ok((select count(*) from public.imoye_audit_log where learner_id = libu_t.id('01') and action = 'curriculum_updated') = 1, 'one update is in the audit log');

-- The library no longer has it: refused, and the copy stays.
delete from public.imoye_library_curricula where name = 'Library update test';
select libu_t.login('a1');
select libu_t.refused(format('select public.anda_for_imoye_update_from_library(libu_t.id(''01''), %L)', :'copy'), 'updating from a curriculum the library no longer has');
select libu_t.logout();
select libu_t.ok((select count(*) from public.imoye_curriculum_items where curriculum_id = :'copy') = 3, 'the copy is still whole');

delete from public.learner_profiles where id in (libu_t.id('01'), libu_t.id('02'));
delete from auth.users where id in (select libu_t.id(u) from unnest(array['a1', 'a2', 'b1']) u);
delete from public.imoye_audit_log where learner_id in (libu_t.id('01'), libu_t.id('02'));
drop schema libu_t cascade;
\echo 'IMOYE library update checks passed.'
