-- Access checks for scripts/085 (a seat for the learner in an adult's held record).
-- Any failure raises 'FAIL: ...' and stops the run.
-- a1 = the record holder, a2 = the adult the record is about, a3 = a parent with a child's record,
-- a4 = a support teacher who also has their own record. One learner each: the free plan allows no more.
\set ON_ERROR_STOP on

drop schema if exists seat_t cascade;
create schema seat_t;
grant usage on schema seat_t to anon, authenticated;
create function seat_t.id(p text) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-0000008500' || p)::uuid $$;
create function seat_t.login(p text) returns void language sql as $$
  select set_config('role', 'authenticated', false),
         set_config('request.jwt.claims', json_build_object('sub', seat_t.id(p), 'role', 'authenticated', 'email', 'seat' || p || '@imoye.example.invalid')::text, false);
$$;
create function seat_t.logout() returns void language sql as $$
  select set_config('request.jwt.claims', '{"role":"service_role"}', false), set_config('role', 'none', false);
$$;
create function seat_t.ok(p_cond boolean, p_msg text) returns void language plpgsql as $$
begin
  if p_cond is not true then raise exception 'FAIL: %', p_msg; end if;
end;
$$;
create function seat_t.refused(p_sql text, p_msg text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then return;
  end;
  raise exception 'FAIL: % was allowed', p_msg;
end;
$$;
grant execute on all functions in schema seat_t to anon, authenticated;

insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data)
select seat_t.id(u), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seat' || u || '@imoye.example.invalid',
       '{"first_name":"CI","last_name":"seat"}'::jsonb
from unnest(array['a1', 'a2', 'a3', 'a4']) u;
insert into public.learner_profiles (id, user_id, name) values
  (seat_t.id('01'), seat_t.id('a1'), 'Adult H'), (seat_t.id('02'), seat_t.id('a3'), 'Child H'), (seat_t.id('03'), seat_t.id('a4'), 'Self H');

select seat_t.login('a1');
insert into public.imoye_learners (learner_id, record_for, held_because) values (seat_t.id('01'), 'adult', 'family_agreed');
insert into public.imoye_domains (id, learner_id, name) values (seat_t.id('d1'), seat_t.id('01'), 'Daily living');
insert into public.imoye_parent_private (learner_id, parent_notes) values (seat_t.id('01'), 'holders only');

-- ---- Where the seat exists ----
select seat_t.login('a3');
insert into public.imoye_learners (learner_id) values (seat_t.id('02'));
select seat_t.ok(public.imoye_invite(seat_t.id('02'), 'seata2@imoye.example.invalid', 'caregiver') is not null, 'the owner of a child''s record can invite');
select seat_t.refused($$select public.imoye_invite(seat_t.id('02'), 'seata1@imoye.example.invalid', 'learner')$$, 'a learner seat in a child''s record');
select seat_t.login('a4');
insert into public.imoye_learners (learner_id, record_for) values (seat_t.id('03'), 'self');
select seat_t.refused($$select public.imoye_invite(seat_t.id('03'), 'seata2@imoye.example.invalid', 'learner')$$, 'a learner seat in a person''s own record');
select seat_t.login('a1');
select public.imoye_invite(seat_t.id('01'), 'seata2@imoye.example.invalid', 'learner');
select seat_t.refused($$select public.imoye_invite(seat_t.id('01'), 'seata3@imoye.example.invalid', 'learner')$$, 'a second learner seat');
select public.imoye_invite(seat_t.id('01'), 'seata4@imoye.example.invalid', 'support_teacher');

select seat_t.login('a2');
select public.accept_support_team_invite((select id from public.support_team_members where learner_id = seat_t.id('01') and imoye_role = 'learner'));
select seat_t.login('a4');
select public.accept_support_team_invite((select id from public.support_team_members where learner_id = seat_t.id('01') and imoye_role = 'support_teacher'));

-- ---- What the learner can and cannot do ----
select seat_t.login('a2');
select seat_t.ok(public.imoye_role(seat_t.id('01')) = 'learner', 'the adult has the learner role');
select seat_t.ok((select count(*) from public.imoye_domains where learner_id = seat_t.id('01')) = 1, 'the learner reads their own record');
select seat_t.ok((select count(*) from public.imoye_team(seat_t.id('01'))) = 3, 'the learner sees who has access');
select seat_t.ok((select count(invited_email) from public.imoye_team(seat_t.id('01'))) = 0, 'but no email addresses');
select seat_t.ok((select count(*) from public.imoye_parent_private) = 0, 'the learner cannot read the holders'' private box');
select seat_t.ok((select count(*) from public.imoye_audit_log) = 0, 'the learner cannot read the audit trail');
select seat_t.ok((select count(*) from public.imoye_learners) = 1, 'the learner sees no other record');
select seat_t.refused($$insert into public.imoye_domains (learner_id, name) values (seat_t.id('01'), 'x')$$, 'the learner adding a learning area');
select seat_t.refused($$select public.imoye_invite(seat_t.id('01'), 'seata3@imoye.example.invalid', 'caregiver')$$, 'the learner inviting someone');
-- Chats are open to the learner like anyone on the team.
select seat_t.ok(public.imoye_start_thread(seat_t.id('01'), 'direct', null, array[seat_t.id('a4')]) is not null, 'the learner can start a chat with a team member');

-- ---- Removing the seat ----
select seat_t.login('a1');
select public.imoye_remove_member((select id from public.support_team_members where learner_id = seat_t.id('01') and imoye_role = 'learner'));
select seat_t.login('a2');
select seat_t.ok((select count(*) from public.imoye_domains) = 0, 'a removed learner reads nothing');
select seat_t.login('a1');
select seat_t.ok(public.imoye_invite(seat_t.id('01'), 'seata3@imoye.example.invalid', 'learner') is not null, 'the seat is free again after removal');
select seat_t.logout();

delete from public.learner_profiles where id in (seat_t.id('01'), seat_t.id('02'), seat_t.id('03'));
delete from auth.users where id in (select seat_t.id(u) from unnest(array['a1', 'a2', 'a3', 'a4']) u);
delete from public.imoye_audit_log where learner_id in (seat_t.id('01'), seat_t.id('02'), seat_t.id('03'));
drop schema seat_t cascade;
\echo 'IMOYE learner-seat checks passed.'
