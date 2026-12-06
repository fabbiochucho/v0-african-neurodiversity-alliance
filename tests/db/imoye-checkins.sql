-- Access checks for scripts/082 (check-ins: three views, only the parent compares).
-- Any failure raises 'FAIL: ...' and stops the run.
-- a1 = a parent, a2 = a support teacher, a5 = a class teacher, a4 = a caregiver, a3 = an outsider.
\set ON_ERROR_STOP on

drop schema if exists chk_t cascade;
create schema chk_t;
grant usage on schema chk_t to anon, authenticated;
create function chk_t.id(p text) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-0000008200' || p)::uuid $$;
create function chk_t.login(p text) returns void language sql as $$
  select set_config('role', 'authenticated', false),
         set_config('request.jwt.claims', json_build_object('sub', chk_t.id(p), 'role', 'authenticated', 'email', 'chk' || p || '@imoye.example.invalid')::text, false);
$$;
create function chk_t.logout() returns void language sql as $$
  select set_config('request.jwt.claims', '{"role":"service_role"}', false), set_config('role', 'none', false);
$$;
create function chk_t.ok(p_cond boolean, p_msg text) returns void language plpgsql as $$
begin
  if p_cond is not true then raise exception 'FAIL: %', p_msg; end if;
end;
$$;
-- Refused for any reason: no permission, a row-level rule, or a check on the values.
create function chk_t.refused(p_sql text, p_msg text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then return;
  end;
  raise exception 'FAIL: % was allowed', p_msg;
end;
$$;
-- This week's Monday, and last week's.
create function chk_t.monday(p_back integer default 0) returns date language sql stable as $$ select date_trunc('week', current_date)::date - 7 * p_back $$;
grant execute on all functions in schema chk_t to anon, authenticated;

insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data)
select chk_t.id(u), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'chk' || u || '@imoye.example.invalid',
       '{"first_name":"CI","last_name":"checkins"}'::jsonb
from unnest(array['a1', 'a2', 'a3', 'a4', 'a5']) u;
insert into public.learner_profiles (id, user_id, name) values (chk_t.id('01'), chk_t.id('a1'), 'Learner G');

select chk_t.login('a1');
insert into public.imoye_learners (learner_id) values (chk_t.id('01'));
select public.imoye_invite(chk_t.id('01'), 'chka2@imoye.example.invalid', 'support_teacher');
select public.imoye_invite(chk_t.id('01'), 'chka5@imoye.example.invalid', 'class_teacher');
select public.imoye_invite(chk_t.id('01'), 'chka4@imoye.example.invalid', 'caregiver');
select chk_t.login('a2');
select public.accept_support_team_invite((select id from public.support_team_members where learner_id = chk_t.id('01') and imoye_role = 'support_teacher'));
select chk_t.login('a5');
select public.accept_support_team_invite((select id from public.support_team_members where learner_id = chk_t.id('01') and imoye_role = 'class_teacher'));
select chk_t.login('a4');
select public.accept_support_team_invite((select id from public.support_team_members where learner_id = chk_t.id('01') and imoye_role = 'caregiver'));

-- ---- Writing: each in their own view, in their own name ----
select chk_t.login('a5');
insert into public.imoye_checkins (id, learner_id, author_id, view, period, period_start, ratings, note)
values (chk_t.id('c1'), chk_t.id('01'), chk_t.id('a5'), 'class', 'day', current_date, '{"attention":1,"mood":3}', 'Class view');
insert into public.imoye_checkins (id, learner_id, author_id, view, period, period_start, ratings)
values (chk_t.id('c2'), chk_t.id('01'), chk_t.id('a5'), 'class', 'week', chk_t.monday(1), '{"attention":2}');
select chk_t.refused($$insert into public.imoye_checkins (id, learner_id, author_id, view, period, period_start, ratings) values (chk_t.id('e1'), chk_t.id('01'), chk_t.id('a5'), 'support', 'day', current_date, '{"attention":1}')$$, 'a class teacher writing in the support view');
select chk_t.refused($$insert into public.imoye_checkins (id, learner_id, author_id, view, period, period_start, ratings) values (chk_t.id('e2'), chk_t.id('01'), chk_t.id('a5'), 'home', 'day', current_date, '{"attention":1}')$$, 'a class teacher writing in the home view');
select chk_t.refused($$insert into public.imoye_checkins (id, learner_id, author_id, view, period, period_start, ratings) values (chk_t.id('e3'), chk_t.id('01'), chk_t.id('a2'), 'class', 'day', current_date, '{"attention":1}')$$, 'writing in someone else''s name');
select chk_t.refused($$insert into public.imoye_checkins (id, learner_id, author_id, view, period, period_start, ratings) values (chk_t.id('e4'), chk_t.id('01'), chk_t.id('a5'), 'class', 'day', current_date, '{"attention":4}')$$, 'a step above 3');
select chk_t.refused($$insert into public.imoye_checkins (id, learner_id, author_id, view, period, period_start, ratings) values (chk_t.id('e5'), chk_t.id('01'), chk_t.id('a5'), 'class', 'day', current_date, '{"weight":1}')$$, 'an area that does not exist');
select chk_t.refused($$insert into public.imoye_checkins (id, learner_id, author_id, view, period, period_start, ratings) values (chk_t.id('e6'), chk_t.id('01'), chk_t.id('a5'), 'class', 'day', current_date, '{}')$$, 'a check-in with no rating and no note');
select chk_t.refused($$insert into public.imoye_checkins (id, learner_id, author_id, view, period, period_start, ratings) values (chk_t.id('e7'), chk_t.id('01'), chk_t.id('a5'), 'class', 'week', chk_t.monday(1) + 1, '{"attention":1}')$$, 'a week that does not start on a Monday');
select chk_t.refused($$insert into public.imoye_checkins (id, learner_id, author_id, view, period, period_start, ratings) values (chk_t.id('e8'), chk_t.id('01'), chk_t.id('a5'), 'class', 'day', current_date + 30, '{"attention":1}')$$, 'a check-in for a day far ahead');
-- Never changed, never removed.
select chk_t.refused($$update public.imoye_checkins set note = 'changed' where id = chk_t.id('c1')$$, 'changing a check-in');
select chk_t.refused($$delete from public.imoye_checkins where id = chk_t.id('c1')$$, 'removing a check-in');

select chk_t.login('a2');
insert into public.imoye_checkins (id, learner_id, author_id, view, period, period_start, ratings)
values (chk_t.id('c3'), chk_t.id('01'), chk_t.id('a2'), 'support', 'day', current_date, '{"attention":3}');
insert into public.imoye_checkins (id, learner_id, author_id, view, period, period_start, ratings)
values (chk_t.id('c4'), chk_t.id('01'), chk_t.id('a2'), 'support', 'week', chk_t.monday(1), format('{"attention":0,"t:%s":2}', chk_t.id('99'))::jsonb);
-- A caregiver takes part only while a parent allows it, and only a parent can allow it.
select chk_t.login('a4');
select chk_t.refused($$insert into public.imoye_checkins (id, learner_id, author_id, view, period, period_start, ratings) values (chk_t.id('e9'), chk_t.id('01'), chk_t.id('a4'), 'care', 'day', current_date, '{"attention":1}')$$, 'a caregiver writing a check-in before a parent allows it');
select chk_t.refused($$insert into public.imoye_checkin_caregivers (learner_id, allowed_by) values (chk_t.id('01'), chk_t.id('a4'))$$, 'a caregiver allowing themselves');
select chk_t.login('a1');
insert into public.imoye_checkin_caregivers (learner_id, allowed_by) values (chk_t.id('01'), chk_t.id('a1'));
select chk_t.login('a4');
insert into public.imoye_checkins (id, learner_id, author_id, view, period, period_start, ratings)
values (chk_t.id('c6'), chk_t.id('01'), chk_t.id('a4'), 'care', 'day', current_date, '{"mood":3}');
select chk_t.refused($$insert into public.imoye_checkins (id, learner_id, author_id, view, period, period_start, ratings) values (chk_t.id('ea'), chk_t.id('01'), chk_t.id('a4'), 'home', 'day', current_date, '{"attention":1}')$$, 'a caregiver writing in the home view');
select chk_t.ok((select array_agg(id) from public.imoye_checkins) = array[chk_t.id('c6')], 'the caregiver reads only their own');
select chk_t.login('a2');
select chk_t.refused($$insert into public.imoye_checkins (id, learner_id, author_id, view, period, period_start, ratings) values (chk_t.id('eb'), chk_t.id('01'), chk_t.id('a2'), 'care', 'day', current_date, '{"attention":1}')$$, 'a teacher writing in the caregiver view');
select chk_t.login('a1');
delete from public.imoye_checkin_caregivers where learner_id = chk_t.id('01');
select chk_t.login('a4');
select chk_t.refused($$insert into public.imoye_checkins (id, learner_id, author_id, view, period, period_start, ratings) values (chk_t.id('ec'), chk_t.id('01'), chk_t.id('a4'), 'care', 'day', current_date, '{"attention":1}')$$, 'a caregiver writing after the parent stopped it');
select chk_t.login('a1');
insert into public.imoye_checkins (id, learner_id, author_id, view, period, period_start, ratings)
values (chk_t.id('c5'), chk_t.id('01'), chk_t.id('a1'), 'home', 'day', current_date, '{"attention":2}');

-- ---- Reading: your own; everything, for the parent ----
select chk_t.ok((select count(*) from public.imoye_checkins where learner_id = chk_t.id('01')) = 6, 'the parent reads all six');
select chk_t.login('a5');
select chk_t.ok((select array_agg(id order by id) from public.imoye_checkins) = array[chk_t.id('c1'), chk_t.id('c2')], 'the class teacher reads only their own');
select chk_t.login('a2');
select chk_t.ok((select array_agg(id order by id) from public.imoye_checkins) = array[chk_t.id('c3'), chk_t.id('c4')], 'the support teacher reads only their own');
select chk_t.login('a4');
select chk_t.ok((select count(*) from public.imoye_checkins) = 1, 'a caregiver still reads only their own');
select chk_t.login('a3');
select chk_t.ok((select count(*) from public.imoye_checkins) = 0 and (select count(*) from public.imoye_checkin_shares) = 0, 'an outsider reads none');
select chk_t.logout();
set role anon;
select chk_t.refused($$select count(*) from public.imoye_checkins$$, 'a signed-out visitor reading check-ins');
reset role;

-- Only the parents are told; the other teacher is not.
select chk_t.ok((select count(*) from public.imoye_notifications where kind = 'checkins' and user_id = chk_t.id('a1')) = 5, 'the parent is told of the five check-ins by the teachers and the caregiver');
select chk_t.ok((select count(*) from public.imoye_notifications where kind = 'checkins' and user_id in (chk_t.id('a2'), chk_t.id('a5'), chk_t.id('a4'))) = 0, 'nobody else is told');

-- ---- Sharing a week ----
select chk_t.login('a2');
select chk_t.refused($$insert into public.imoye_checkin_shares (learner_id, week_start, shared_by) values (chk_t.id('01'), chk_t.monday(1), chk_t.id('a2'))$$, 'a teacher sharing a week');
select chk_t.login('a1');
select chk_t.refused($$insert into public.imoye_checkin_shares (learner_id, week_start, shared_by) values (chk_t.id('01'), chk_t.monday(1) + 2, chk_t.id('a1'))$$, 'sharing a week that does not start on a Monday');
insert into public.imoye_checkin_shares (learner_id, week_start, shared_by) values (chk_t.id('01'), chk_t.monday(1), chk_t.id('a1'));
-- Last week is open to both teachers; today (this week) is not.
select chk_t.login('a2');
select chk_t.ok((select array_agg(id order by id) from public.imoye_checkins) = array[chk_t.id('c2'), chk_t.id('c3'), chk_t.id('c4')], 'the support teacher now also reads the class view of the shared week, and nothing else');
delete from public.imoye_checkin_shares where learner_id = chk_t.id('01');
select chk_t.ok((select count(*) from public.imoye_checkin_shares where learner_id = chk_t.id('01')) = 1, 'a teacher cannot close a shared week');
select chk_t.login('a4');
select chk_t.ok((select count(*) from public.imoye_checkins) = 1, 'a shared week opens nothing more to a caregiver');
select chk_t.login('a1');
delete from public.imoye_checkin_shares where learner_id = chk_t.id('01') and week_start = chk_t.monday(1);
select chk_t.login('a2');
select chk_t.ok((select count(*) from public.imoye_checkins) = 2, 'closing the week hides it again');

-- A teacher who leaves the team reads nothing, not even their own.
select chk_t.login('a1');
select public.imoye_remove_member((select id from public.support_team_members where learner_id = chk_t.id('01') and imoye_role = 'class_teacher'));
select chk_t.login('a5');
select chk_t.ok((select count(*) from public.imoye_checkins) = 0, 'a removed teacher reads none');
select chk_t.logout();

delete from public.learner_profiles where id = chk_t.id('01');
delete from auth.users where id in (select chk_t.id(u) from unnest(array['a1', 'a2', 'a3', 'a4', 'a5']) u);
delete from public.imoye_audit_log where learner_id = chk_t.id('01');
drop schema chk_t cascade;
\echo 'IMOYE check-in checks passed.'
