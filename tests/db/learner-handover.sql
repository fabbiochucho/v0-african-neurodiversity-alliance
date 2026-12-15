-- Checks for scripts/086 (handing a learner over to another account).
-- Any failure raises 'FAIL: ...' and stops the run.
-- a1 holds learner 01 (a child, in IMOYE). b1 is offered it. b2 holds learner 02 (an adult, held).
-- c1 teaches learner 01 and is the adult learner 02 is about. d1 is an outsider, later suspended.
\set ON_ERROR_STOP on

drop schema if exists ho_t cascade;
create schema ho_t;
grant usage on schema ho_t to anon, authenticated;
create function ho_t.id(p text) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-0000008600' || p)::uuid $$;
create function ho_t.mail(p text) returns text language sql immutable as $$ select 'ho' || p || '@imoye.example.invalid' $$;
create function ho_t.login(p text) returns void language sql as $$
  select set_config('role', 'authenticated', false),
         set_config('request.jwt.claims', json_build_object('sub', ho_t.id(p), 'role', 'authenticated', 'email', ho_t.mail(p))::text, false);
$$;
create function ho_t.logout() returns void language sql as $$
  select set_config('request.jwt.claims', '{"role":"service_role"}', false), set_config('role', 'none', false);
$$;
create function ho_t.ok(p_cond boolean, p_msg text) returns void language plpgsql as $$
begin
  if p_cond is not true then raise exception 'FAIL: %', p_msg; end if;
end;
$$;
create function ho_t.refused(p_sql text, p_msg text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then return;
  end;
  raise exception 'FAIL: % was allowed', p_msg;
end;
$$;
grant execute on all functions in schema ho_t to anon, authenticated;

insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data)
select ho_t.id(u), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', ho_t.mail(u),
       '{"first_name":"CI","last_name":"handover"}'::jsonb
from unnest(array['a1', 'b1', 'b2', 'c1', 'd1']) u;
insert into public.learner_profiles (id, user_id, name) values (ho_t.id('01'), ho_t.id('a1'), 'Learner One'), (ho_t.id('02'), ho_t.id('b2'), 'Learner Two');

select ho_t.login('a1');
insert into public.imoye_learners (learner_id) values (ho_t.id('01'));
select public.imoye_invite(ho_t.id('01'), ho_t.mail('c1'), 'class_teacher');
select public.imoye_invite(ho_t.id('01'), ho_t.mail('b1'), 'caregiver');
insert into public.imoye_parent_private (learner_id, parent_notes) values (ho_t.id('01'), 'private');
select ho_t.login('c1');
select public.accept_support_team_invite((select id from public.support_team_members where learner_id = ho_t.id('01') and imoye_role = 'class_teacher'));
select ho_t.login('b2');
insert into public.imoye_learners (learner_id, record_for, held_because) values (ho_t.id('02'), 'adult', 'family_agreed');
select ho_t.logout();

-- What the old owner made, written as the server would.
insert into public.ieps (id, learner_id, created_by, title) values (ho_t.id('e1'), ho_t.id('01'), ho_t.id('a1'), 'Plan');
insert into public.reports (learner_id, generated_by, content) values (ho_t.id('01'), ho_t.id('a1'), 'Report');
insert into public.screenings (learner_id, screened_by, kind) values (ho_t.id('01'), ho_t.id('a1'), 'quick');
insert into public.audit_log (actor_id, owner_id, learner_id, action, resource) values (ho_t.id('a1'), ho_t.id('a1'), ho_t.id('01'), 'view', 'ci');
insert into public.learner_records (learner_id, created_by, kind, record_type, file_path)
values (ho_t.id('01'), ho_t.id('a1'), 'professional_input', 'diagnosis', ho_t.id('a1')::text || '/' || ho_t.id('01')::text || '/f.pdf');
insert into storage.objects (bucket_id, name) values ('learner-files', ho_t.id('a1')::text || '/' || ho_t.id('01')::text || '/f.pdf');
insert into storage.objects (bucket_id, name) values ('learner-files', ho_t.id('a1')::text || '/loose.pdf');

-- ---- Offering ----
select ho_t.login('d1');
select ho_t.refused($$select public.learner_handover_offer(ho_t.id('01'), ho_t.mail('d1'), false)$$, 'an outsider offering someone else''s learner');
select ho_t.login('c1');
select ho_t.refused($$select public.learner_handover_offer(ho_t.id('01'), ho_t.mail('b1'), false)$$, 'a team member offering the learner');
select ho_t.login('a1');
select ho_t.refused($$select public.learner_handover_offer(ho_t.id('01'), ho_t.mail('a1'), false)$$, 'offering a record to yourself');
select ho_t.ok((select count(*) from storage.objects where bucket_id = 'learner-files') = 2, 'before: the owner reads their uploaded files');
select public.learner_handover_offer(ho_t.id('01'), ho_t.mail('d1'), false);
select public.learner_handover_offer(ho_t.id('01'), ho_t.mail('b1'), false);
select ho_t.ok((select count(*) from public.learner_handovers where status = 'pending') = 1, 'a new offer replaces the one before it');
select ho_t.refused($$update public.learner_handovers set to_email = ho_t.mail('d1')$$, 'changing an offer directly');

-- ---- Before anyone accepts, nothing has moved ----
select ho_t.login('d1');
select ho_t.ok((select count(*) from public.learner_handovers_for_me()) = 0, 'a replaced offer is no longer waiting');
select ho_t.refused($$select public.learner_handover_accept((select id from public.learner_handovers where status = 'cancelled'))$$, 'accepting a replaced offer');
select ho_t.login('b1');
select ho_t.ok((select count(*) from public.learner_handovers_for_me() where learner_name = 'Learner One' and not to_is_learner) = 1, 'the person offered it sees it waiting');
select ho_t.ok((select count(*) from public.ieps) = 0 and (select count(*) from public.learner_profiles) = 0, 'and reads nothing of the record yet');
select ho_t.ok((select count(*) from storage.objects where bucket_id = 'learner-files') = 0, 'nor its files');

-- ---- A lapsed offer ----
select ho_t.logout();
update public.learner_handovers set expires_at = now() - interval '1 minute' where status = 'pending';
select ho_t.login('b1');
select ho_t.refused($$select public.learner_handover_accept((select id from public.learner_handovers where status = 'pending'))$$, 'accepting a lapsed offer');
select ho_t.logout();
update public.learner_handovers set expires_at = now() + interval '1 day' where status = 'pending';

-- ---- Accepting ----
select ho_t.login('b1');
select ho_t.ok(public.learner_handover_accept((select id from public.learner_handovers where status = 'pending')) = ho_t.id('01'), 'the person offered it accepts');
select ho_t.ok((select user_id from public.learner_profiles where id = ho_t.id('01')) = ho_t.id('b1'), 'the learner is theirs');
select ho_t.ok(public.imoye_role(ho_t.id('01')) = 'parent_admin', 'they run the IMOYE record');
select ho_t.ok((select count(*) from public.ieps where created_by = ho_t.id('b1')) = 1, 'the plan is theirs');
select ho_t.ok((select count(*) from public.reports where generated_by = ho_t.id('b1')) = 1, 'the reports are theirs');
select ho_t.ok((select count(*) from public.screenings where screened_by = ho_t.id('b1')) = 1, 'the screenings are theirs');
select ho_t.ok((select count(*) from public.audit_log where learner_id = ho_t.id('01')) = 2, 'the history came with the learner, with the hand-over on it');
select ho_t.ok((select parent_notes from public.imoye_parent_private where learner_id = ho_t.id('01')) = 'private', 'the private box passed on');
select ho_t.ok((select count(*) from public.support_team_members where learner_id = ho_t.id('01') and owner_id = ho_t.id('b1')) = 2, 'the team is theirs: the teacher and the old owner');
select ho_t.ok((select count(*) from public.support_team_members where learner_id = ho_t.id('01') and member_user_id = ho_t.id('b1')) = 0
  and (select count(*) from public.support_team_members where learner_id = ho_t.id('01') and invited_email = ho_t.mail('b1')) = 0, 'their own old seat is gone');
select ho_t.ok((select count(*) from storage.objects where bucket_id = 'learner-files') = 1, 'they read the learner''s file, and not the old owner''s other file');
select ho_t.ok((select count(*) from public.imoye_audit_log where learner_id = ho_t.id('01') and action = 'handover_accepted') = 1, 'the hand-over is on the IMOYE audit trail');
select ho_t.refused($$select public.learner_handover_accept((select id from public.learner_handovers where status = 'accepted' limit 1))$$, 'accepting twice');

-- ---- The old owner ----
select ho_t.login('a1');
select ho_t.ok(public.imoye_role(ho_t.id('01')) = 'co_parent', 'the old owner stays with full IMOYE access');
select ho_t.ok((select count(*) from storage.objects where bucket_id = 'learner-files') = 1, 'the old owner reads their own loose file but no longer the learner''s');
delete from public.ieps where id = ho_t.id('e1');
select ho_t.logout();
select ho_t.ok((select count(*) from public.ieps where id = ho_t.id('e1')) = 1, 'the old owner cannot delete the plan');
select ho_t.login('a1');
select ho_t.refused($$select public.learner_handover_offer(ho_t.id('01'), ho_t.mail('d1'), false)$$, 'the old owner offering it again');
select ho_t.login('c1');
select ho_t.ok(public.imoye_role(ho_t.id('01')) = 'class_teacher', 'the teacher keeps their seat');
select ho_t.login('b1');
select public.imoye_remove_member((select id from public.support_team_members where learner_id = ho_t.id('01') and member_user_id = ho_t.id('a1')));
select ho_t.login('a1');
select ho_t.ok(public.imoye_role(ho_t.id('01')) is null, 'the new owner can remove the old owner');

-- ---- Limits ----
select ho_t.login('b2');
select public.learner_handover_offer(ho_t.id('02'), ho_t.mail('b1'), false);
select ho_t.login('b1');
select ho_t.refused($$select public.learner_handover_accept((select id from public.learner_handovers_for_me() limit 1))$$, 'taking a learner beyond the plan''s limit');
select public.learner_handover_close((select id from public.learner_handovers_for_me() limit 1));
select ho_t.logout();
select ho_t.ok((select count(*) from public.learner_handovers where learner_id = ho_t.id('02') and status = 'declined') = 1, 'the person offered it can decline');
insert into public.account_admin_status (user_id, suspended_at, updated_by) values (ho_t.id('d1'), now(), 'ci');
select ho_t.login('b2');
select public.learner_handover_offer(ho_t.id('02'), ho_t.mail('d1'), false);
select ho_t.login('d1');
select ho_t.refused($$select public.learner_handover_accept((select id from public.learner_handovers_for_me() limit 1))$$, 'a suspended account taking a learner');
select ho_t.login('b2');
select public.learner_handover_close((select id from public.learner_handovers where learner_id = ho_t.id('02') and status = 'pending'));
select ho_t.ok((select count(*) from public.learner_handovers where learner_id = ho_t.id('02') and status = 'cancelled') = 1, 'the person who offered can cancel');

-- ---- To the person the record is about, and on from them ----
select public.learner_handover_offer(ho_t.id('02'), ho_t.mail('c1'), true);
select ho_t.login('c1');
select public.learner_handover_accept((select id from public.learner_handovers_for_me() limit 1));
select ho_t.ok((select record_for from public.imoye_learners where learner_id = ho_t.id('02')) = 'self'
  and (select held_because from public.imoye_learners where learner_id = ho_t.id('02')) is null, 'handed to the person it is about, the record becomes their own');
select ho_t.refused($$select public.learner_handover_offer(ho_t.id('02'), ho_t.mail('a1'), true)$$, 'handing your own record to "the person it is about"');
select public.learner_handover_offer(ho_t.id('02'), ho_t.mail('a1'), false);
select ho_t.login('a1');
select public.learner_handover_accept((select id from public.learner_handovers_for_me() limit 1));
select ho_t.ok((select record_for from public.imoye_learners where learner_id = ho_t.id('02')) = 'adult'
  and (select held_because from public.imoye_learners where learner_id = ho_t.id('02')) = 'person_agreed', 'handed on by that person, it is held with their agreement');
select ho_t.logout();

-- Supabase refuses a direct delete of file rows unless this is set; these rows have no file behind them.
select set_config('storage.allow_delete_query', 'true', false);
delete from storage.objects where bucket_id = 'learner-files' and name like ho_t.id('a1')::text || '/%';
delete from public.learner_profiles where id in (ho_t.id('01'), ho_t.id('02'));
delete from public.imoye_audit_log where learner_id in (ho_t.id('01'), ho_t.id('02'));
delete from public.audit_log where owner_id in (select ho_t.id(u) from unnest(array['a1', 'b1', 'b2', 'c1', 'd1']) u);
delete from auth.users where id in (select ho_t.id(u) from unnest(array['a1', 'b1', 'b2', 'c1', 'd1']) u);
drop schema ho_t cascade;
\echo 'Learner hand-over checks passed.'
