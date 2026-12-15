-- Access checks for scripts/070 (IMOYE), run in CI against the local Supabase.
-- Any failure raises 'FAIL: ...' and stops the run.
-- Family A: parent admin a1, co-parent a2, class teacher a3, support teacher a4, caregiver a5.
-- Family B: parent admin b1. Outsider: c1 (signed in, on nobody's team).
\set ON_ERROR_STOP on

drop schema if exists imoye_t cascade;
create schema imoye_t;
grant usage on schema imoye_t to anon, authenticated;
set search_path = public, imoye_t;

create function imoye_t.id(p text) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-0000001e00' || p)::uuid $$;
create function imoye_t.login(p_user text) returns void language sql as $$
  select set_config('role', 'authenticated', false),
         set_config('request.jwt.claims', json_build_object('sub', imoye_t.id(p_user), 'role', 'authenticated', 'email', p_user || '@imoye.example.invalid')::text, false);
$$;
create function imoye_t.logout() returns void language sql as $$
  select set_config('request.jwt.claims', '{"role":"service_role"}', false), set_config('role', 'none', false);
$$;
create function imoye_t.ok(p_cond boolean, p_msg text) returns void language plpgsql as $$
begin
  if p_cond is not true then raise exception 'FAIL: %', p_msg; end if;
end;
$$;
-- The statement must be refused by a grant, a policy (42501) or a rule in the
-- schema (P0001). Any other error is a mistake in the test and fails it.
create function imoye_t.refused(p_sql text, p_msg text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when insufficient_privilege or raise_exception then
    return;
  end;
  raise exception 'FAIL: % (statement was allowed)', p_msg;
end;
$$;
-- The statement must change no rows (hidden by RLS) or be refused.
create function imoye_t.no_effect(p_sql text, p_msg text) returns void language plpgsql as $$
declare n integer;
begin
  begin
    execute p_sql;
    get diagnostics n = row_count;
  exception when insufficient_privilege then
    return;
  end;
  if n > 0 then raise exception 'FAIL: % (% row(s) changed)', p_msg, n; end if;
end;
$$;
grant execute on all functions in schema imoye_t to anon, authenticated;

insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data)
select imoye_t.id(u), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', u || '@imoye.example.invalid',
       json_build_object('first_name', 'CI', 'last_name', u)::jsonb
from unnest(array['a1', 'a2', 'a3', 'a4', 'a5', 'b1', 'c1']) u;

insert into public.learner_profiles (id, user_id, name) values
  (imoye_t.id('1a'), imoye_t.id('a1'), 'Learner A'),
  (imoye_t.id('1b'), imoye_t.id('b1'), 'Learner B');
update public.learner_profiles set country = 'Nigeria' where id = imoye_t.id('1a');

-- ---- Turning IMOYE on: the learner's owner only -------------------------------------
select imoye_t.login('b1');
select imoye_t.ok(imoye_role(imoye_t.id('1b')) is null, 'no IMOYE role before IMOYE is turned on for the learner');
select imoye_t.refused($$insert into imoye_learners (learner_id) values (imoye_t.id('1a'))$$, 'turning IMOYE on for someone else''s learner');
insert into imoye_learners (learner_id) values (imoye_t.id('1b'));

select imoye_t.login('a1');
insert into imoye_learners (learner_id, year_group) values (imoye_t.id('1a'), 'Year 1') returning learner_id;
insert into imoye_parent_private (learner_id, monthly_fee_ngn, parent_notes) values (imoye_t.id('1a'), 1000, 'private note');
insert into imoye_domains (id, learner_id, name) values (imoye_t.id('d1'), imoye_t.id('1a'), 'Domain one');
insert into imoye_targets (id, learner_id, domain_id, title) values (imoye_t.id('e1'), imoye_t.id('1a'), imoye_t.id('d1'), 'Target one');
select imoye_t.ok(imoye_role(imoye_t.id('1a')) = 'parent_admin', 'the owner is the parent administrator');

-- ---- Family B and an outsider see nothing of family A -------------------------------
select imoye_t.login('b1');
select imoye_t.ok((select count(*) from imoye_my_learners()) = 1, 'family B lists only its own learner');
select imoye_t.ok((select count(*) from imoye_learners where learner_id = imoye_t.id('1a')) = 0, 'family B cannot read family A''s IMOYE details');
select imoye_t.ok((select count(*) from imoye_parent_private) = 0, 'family B cannot read family A''s fee');
select imoye_t.ok((select count(*) from imoye_targets) = 0, 'family B cannot read family A''s targets');
select imoye_t.ok((select count(*) from imoye_team(imoye_t.id('1a'))) = 0, 'family B cannot list family A''s team');
select imoye_t.ok(imoye_role(imoye_t.id('1a')) is null, 'family B has no role on family A''s learner');
select imoye_t.refused($$select imoye_invite(imoye_t.id('1a'), 'b1@imoye.example.invalid', 'co_parent')$$, 'family B inviting itself to family A');
select imoye_t.refused($$insert into imoye_targets (learner_id, domain_id, title) values (imoye_t.id('1a'), imoye_t.id('d1'), 'x')$$, 'family B adding a target to family A');
select imoye_t.refused($$insert into imoye_parent_private (learner_id, monthly_fee_ngn) values (imoye_t.id('1a'), 1)$$, 'family B writing family A''s fee');

select imoye_t.login('c1');
select imoye_t.ok((select count(*) from imoye_my_learners()) = 0, 'an outsider lists no learners');

select imoye_t.logout();
set role anon;
select imoye_t.refused($$select count(*) from imoye_learners$$, 'a signed-out visitor reading IMOYE learners');
select imoye_t.refused($$select count(*) from imoye_daily_reports$$, 'a signed-out visitor reading reports');
select imoye_t.refused($$select imoye_role(imoye_t.id('1a'))$$, 'a signed-out visitor calling a function');
select imoye_t.refused($$select imoye_learner_country(imoye_t.id('1a'))$$, 'a signed-out visitor asking for a learner''s country');
reset role;

-- ---- Invitations (no plan needed in the pilot: a1 is on the free plan) --------------
select imoye_t.login('a1');
select imoye_invite(imoye_t.id('1a'), 'a2@imoye.example.invalid', 'co_parent');
select imoye_invite(imoye_t.id('1a'), 'A3@imoye.example.invalid ', 'class_teacher');
select imoye_invite(imoye_t.id('1a'), 'a4@imoye.example.invalid', 'support_teacher');
select imoye_invite(imoye_t.id('1a'), 'a5@imoye.example.invalid', 'caregiver');
select imoye_t.refused($$select imoye_invite(imoye_t.id('1a'), 'a1@imoye.example.invalid', 'co_parent')$$, 'inviting yourself');
select imoye_t.refused($$select imoye_invite(imoye_t.id('1a'), 'c1@imoye.example.invalid', 'headteacher')$$, 'inviting with an unknown role');
select imoye_t.ok((select count(*) from imoye_team(imoye_t.id('1a'))) = 5, 'the parent sees pending invites');

select imoye_t.login('c1');
select imoye_t.refused($$select accept_support_team_invite((select id from support_team_members where learner_id = imoye_t.id('1a') limit 1))$$, 'accepting an invite sent to someone else');
select imoye_t.login('a3');
select imoye_t.ok((select count(*) from imoye_my_learners()) = 0, 'an invited person sees nothing before accepting');
select imoye_t.no_effect($$update support_team_members set status = 'active', member_user_id = imoye_t.id('a3') where learner_id = imoye_t.id('1a')$$, 'activating an invite without the accept function');
select imoye_t.ok(accept_support_team_invite((select id from support_team_members where invited_email = 'a3@imoye.example.invalid')) = imoye_t.id('1a'), 'class teacher accepts');
select imoye_t.login('a2');
select imoye_t.ok(accept_support_team_invite((select id from support_team_members where invited_email = 'a2@imoye.example.invalid')) = imoye_t.id('1a'), 'co-parent accepts');
select imoye_t.login('a4');
select imoye_t.ok(accept_support_team_invite((select id from support_team_members where invited_email = 'a4@imoye.example.invalid')) = imoye_t.id('1a'), 'support teacher accepts');
select imoye_t.refused($$select imoye_invite(imoye_t.id('1a'), 'c1@imoye.example.invalid', 'co_parent')$$, 'a teacher inviting someone');

-- ---- An IMOYE role opens IMOYE only, nothing else in ANDA ---------------------------
select imoye_t.login('a3');
select imoye_t.ok((select name from imoye_my_learners()) = 'Learner A', 'class teacher gets the learner''s name through IMOYE');
select imoye_t.ok((select count(*) from learner_profiles where id = imoye_t.id('1a')) = 0, 'but cannot read the ANDA learner profile');
select imoye_t.ok(imoye_learner_country(imoye_t.id('1a')) = 'Nigeria', 'class teacher gets the learner''s country for public holidays (script 078)');
select imoye_t.ok(imoye_learner_country(imoye_t.id('1b')) is null, 'but not the country of a learner in another family');
select imoye_t.ok(not has_permission(imoye_t.id('1a'), 'view'), 'and has no ANDA permission on the learner');

-- ---- The fee and parent notes: parents only -----------------------------------------
select imoye_t.ok((select count(*) from imoye_parent_private) = 0, 'class teacher cannot read the fee or parent notes');
select imoye_t.no_effect($$update imoye_parent_private set monthly_fee_ngn = 1$$, 'class teacher changing the fee');
select imoye_t.ok((select count(*) from imoye_audit_log) = 0, 'class teacher cannot read the audit trail');
select imoye_t.ok((select count(invited_email) from imoye_team(imoye_t.id('1a'))) = 0, 'class teacher sees team names but no email addresses');
select imoye_t.ok((select count(*) from imoye_team(imoye_t.id('1a'))) = 4, 'class teacher sees active members only');
select imoye_t.no_effect($$update imoye_learners set year_group = 'x'$$, 'a teacher changing the learner''s IMOYE details');
select imoye_t.login('a4');
select imoye_t.ok((select count(*) from imoye_parent_private) = 0, 'support teacher cannot read their own fee record or parent notes');
select imoye_t.login('a2');
select imoye_t.ok((select monthly_fee_ngn from imoye_parent_private) = 1000, 'co-parent reads the fee');
select imoye_t.refused($$select imoye_remove_member((select id from support_team_members where invited_email = 'a3@imoye.example.invalid'))$$, 'co-parent removing a team member');

-- ---- Daily report: support teacher only, insert-only, idempotent --------------------
select imoye_t.login('a4');
select imoye_t.ok(imoye_submit_daily_report(jsonb_build_object(
  'id', imoye_t.id('91'), 'learner_id', imoye_t.id('1a'), 'report_date', '2026-01-05', 'attendance', 'present',
  'start_time', '08:00', 'end_time', '16:00', 'taught', 'x', 'showed', 'y',
  'activities', jsonb_build_array(jsonb_build_object('id', imoye_t.id('71'), 'target_id', imoye_t.id('e1'), 'activity', 'Activity', 'assistance_code', 'I')))),
  'support teacher submits a daily report');
select imoye_t.ok(not imoye_submit_daily_report(jsonb_build_object(
  'id', imoye_t.id('91'), 'learner_id', imoye_t.id('1a'), 'report_date', '2026-01-05', 'attendance', 'present',
  'activities', jsonb_build_array(jsonb_build_object('id', imoye_t.id('71'), 'target_id', imoye_t.id('e1'), 'activity', 'Activity', 'assistance_code', 'I')))),
  'sending the same report again reports "already stored"');
select imoye_t.ok((select count(*) from imoye_daily_reports) = 1 and (select count(*) from imoye_report_activities) = 1, 'the repeated report is stored once');
select imoye_t.refused($$update imoye_daily_reports set taught = 'changed'$$, 'editing a submitted report');
select imoye_t.refused($$delete from imoye_daily_reports$$, 'deleting a submitted report');
select imoye_t.refused($$update imoye_report_activities set assistance_code = 'P'$$, 'editing a submitted result');
select imoye_t.ok(imoye_submit_daily_report(jsonb_build_object(
  'id', imoye_t.id('92'), 'learner_id', imoye_t.id('1a'), 'report_date', '2026-01-05', 'attendance', 'present', 'supersedes', imoye_t.id('91'),
  'activities', jsonb_build_array(jsonb_build_object('id', imoye_t.id('72'), 'target_id', imoye_t.id('e1'), 'activity', 'Activity', 'assistance_code', 'G')))),
  'a correction is a new revision');
select imoye_t.refused($$select imoye_submit_daily_report(jsonb_build_object('id', imoye_t.id('93'), 'learner_id', imoye_t.id('1b'), 'report_date', '2026-01-05', 'attendance', 'present'))$$, 'reporting on another family''s learner');
select imoye_t.refused($$insert into imoye_parent_verifications (id, learner_id, target_id, verified_by, verified_on, assistance_code) values (imoye_t.id('81'), imoye_t.id('1a'), imoye_t.id('e1'), imoye_t.id('a4'), '2026-01-05', 'I')$$, 'a teacher recording a parent verification');
select imoye_t.refused($$insert into imoye_class_updates (id, learner_id, author_id, kind, week_start) values (imoye_t.id('61'), imoye_t.id('1a'), imoye_t.id('a4'), 'weekly_update', '2026-01-05')$$, 'support teacher writing the class teacher''s weekly update');
select imoye_t.no_effect($$update imoye_targets set status = 'mastered' where id = imoye_t.id('e1')$$, 'a teacher marking mastery');

select imoye_t.login('a3');
select imoye_t.refused($$select imoye_submit_daily_report(jsonb_build_object('id', imoye_t.id('94'), 'learner_id', imoye_t.id('1a'), 'report_date', '2026-01-06', 'attendance', 'present'))$$, 'class teacher writing the daily report');
select imoye_t.refused($$select imoye_submit_daily_report(jsonb_build_object('id', imoye_t.id('95'), 'learner_id', imoye_t.id('1a'), 'report_date', '2026-01-05', 'attendance', 'present', 'supersedes', imoye_t.id('92')))$$, 'correcting someone else''s report');
insert into imoye_class_updates (id, learner_id, author_id, kind, week_start, subjects) values (imoye_t.id('62'), imoye_t.id('1a'), imoye_t.id('a3'), 'weekly_update', '2026-01-05', 'Maths');
insert into imoye_class_updates (id, learner_id, author_id, kind, observation) values (imoye_t.id('63'), imoye_t.id('1a'), imoye_t.id('a3'), 'observation', 'Observation');
select imoye_t.refused($$update imoye_class_updates set subjects = 'changed'$$, 'editing a submitted weekly update');

-- ---- Parent verification and mastery ------------------------------------------------
select imoye_t.login('a1');
select imoye_t.ok((select count(*) from imoye_daily_reports) = 2, 'parent reads both revisions of the report');
-- The only 'I' was in the report that has since been corrected to 'G': nothing counts yet.
select imoye_t.refused($$update imoye_targets set status = 'mastered' where id = imoye_t.id('e1')$$, 'mastery with no current independent result');
insert into imoye_parent_verifications (id, learner_id, target_id, verified_by, verified_on, assistance_code) values (imoye_t.id('82'), imoye_t.id('1a'), imoye_t.id('e1'), imoye_t.id('a1'), '2026-01-06', 'I');
select imoye_t.refused($$update imoye_targets set status = 'mastered' where id = imoye_t.id('e1')$$, 'mastery from one assessment');
insert into imoye_parent_verifications (id, learner_id, target_id, verified_by, verified_on, assistance_code) values (imoye_t.id('83'), imoye_t.id('1a'), imoye_t.id('e1'), imoye_t.id('a1'), '2026-01-08', 'I');
update imoye_targets set status = 'mastered' where id = imoye_t.id('e1');
select imoye_t.ok((select mastered_by from imoye_targets where id = imoye_t.id('e1')) = imoye_t.id('a1'), 'mastery after independent results on two days, by a parent');
select imoye_t.ok((select count(*) from imoye_report_activities where assistance_code = 'G') = 1 and (select count(*) from imoye_parent_verifications) = 2, 'teacher results and parent checks stay separate records');
select imoye_t.refused($$update imoye_parent_verifications set assistance_code = 'P'$$, 'editing a parent verification');

-- ---- Notifications ------------------------------------------------------------------
select imoye_t.ok((select count(*) from imoye_notifications where kind = 'daily_reports') = 2, 'parent is told about each report revision');
select imoye_t.ok((select count(*) from imoye_notifications where user_id <> imoye_t.id('a1')) = 0, 'a person reads only their own notifications');
select imoye_t.ok((select count(*) from imoye_notifications where actor_id = imoye_t.id('a1')) = 0, 'nobody is notified of their own action');
update imoye_notifications set read_at = now();
select imoye_t.refused($$update imoye_notifications set kind = 'x'$$, 'rewriting a notification');

-- ---- Chat ---------------------------------------------------------------------------
select imoye_t.login('a3');
select imoye_t.ok(imoye_start_thread(imoye_t.id('1a'), 'direct', null, array[imoye_t.id('a1')]) is not null, 'class teacher opens a one-to-one chat with the parent');
select imoye_t.ok((select count(*) from imoye_threads) = 1, 'one chat exists');
select imoye_t.ok(imoye_start_thread(imoye_t.id('1a'), 'direct', null, array[imoye_t.id('a1')]) = (select id from imoye_threads), 'opening it again returns the same chat');
insert into imoye_messages (id, thread_id, sender_id, body) select imoye_t.id('51'), id, imoye_t.id('a3'), 'Hello' from imoye_threads;
select imoye_t.refused($$select imoye_start_thread(imoye_t.id('1a'), 'direct', null, array[imoye_t.id('b1')])$$, 'chatting with someone outside the team');
select imoye_t.refused($$insert into imoye_messages (id, thread_id, sender_id, body) select imoye_t.id('52'), id, imoye_t.id('a1'), 'Forged' from imoye_threads$$, 'sending a message as someone else');
select imoye_start_thread(imoye_t.id('1a'), 'group', 'Teachers', array[imoye_t.id('a4'), imoye_t.id('a2')]);
select imoye_t.refused($$insert into imoye_messages (id, thread_id, sender_id, body) select imoye_t.id('53'), id, imoye_t.id('a3'), 'Too early' from imoye_threads where kind = 'group'$$, 'posting in a group chat before a parent approves it');
select imoye_t.refused($$select imoye_approve_thread((select id from imoye_threads where kind = 'group'))$$, 'a teacher approving a group chat');

select imoye_t.login('a4');
select imoye_t.ok((select count(*) from imoye_messages) = 0, 'someone outside a one-to-one chat cannot read it');
select imoye_t.ok((select count(*) from imoye_threads where kind = 'direct') = 0, 'or see that it exists');

select imoye_t.login('a1');
select imoye_t.ok((select count(*) from imoye_messages) = 1, 'the parent reads the message');
select imoye_t.ok((select count(*) from imoye_notifications where kind = 'message' and read_at is null) = 1, 'and is notified of it');
select imoye_t.ok((select count(*) from imoye_notifications where kind = 'group_chat_request') = 1, 'and is asked to approve the group chat');
select imoye_approve_thread((select id from imoye_threads where kind = 'group'));
select imoye_t.login('a3');
insert into imoye_messages (id, thread_id, sender_id, body) select imoye_t.id('54'), id, imoye_t.id('a3'), 'Now allowed' from imoye_threads where kind = 'group';
select imoye_start_thread(imoye_t.id('1a'), 'direct', null, array[imoye_t.id('a4')]);
insert into imoye_messages (id, thread_id, sender_id, body)
  select imoye_t.id('56'), tm.thread_id, imoye_t.id('a3'), 'Teacher to teacher' from imoye_thread_members tm join imoye_threads th on th.id = tm.thread_id
  where th.kind = 'direct' and tm.user_id = imoye_t.id('a4');

-- Parents read every chat about their child, including ones they are not in, but post only in their own.
select imoye_t.login('a1');
select imoye_t.ok((select count(*) from imoye_threads) = 3 and (select count(*) from imoye_messages) = 3, 'the parent administrator reads every chat, including teacher-to-teacher');
select imoye_t.refused($$insert into imoye_messages (id, thread_id, sender_id, body) values (imoye_t.id('57'), (select thread_id from imoye_messages where id = imoye_t.id('56')), imoye_t.id('a1'), 'x')$$, 'a parent posting in a chat they are not in');
select imoye_t.login('a2');
select imoye_t.ok((select count(*) from imoye_messages) = 3, 'the co-parent reads every chat too');
select imoye_t.login('a4');
select imoye_t.ok((select count(*) from imoye_messages) = 2, 'a teacher still reads only the chats they are in');

select imoye_t.login('b1');
select imoye_t.ok((select count(*) from imoye_threads) = 0 and (select count(*) from imoye_messages) = 0, 'family B reads none of family A''s chats');
select imoye_t.ok((select count(*) from imoye_daily_reports) = 0 and (select count(*) from imoye_class_updates) = 0
  and (select count(*) from imoye_parent_verifications) = 0 and (select count(*) from imoye_report_activities) = 0
  and (select count(*) from imoye_notifications) = 0 and (select count(*) from imoye_audit_log) = 0,
  'family B reads none of family A''s records');

-- ---- Audit trail --------------------------------------------------------------------
select imoye_t.login('a1');
select imoye_t.ok((select count(*) from imoye_audit_log where action = 'invite_created') = 4, 'invites are audited');
select imoye_t.ok((select count(*) from imoye_audit_log where action = 'invite_accepted') = 3, 'acceptances are audited');
select imoye_t.ok((select count(*) from imoye_audit_log where action = 'daily_reports_submitted') = 2, 'report submissions are audited');
select imoye_t.ok((select count(*) from imoye_audit_log where action = 'target_mastered') = 1, 'mastery is audited');
select imoye_t.refused($$delete from imoye_audit_log$$, 'deleting the audit trail');
select imoye_t.refused($$update imoye_audit_log set action = 'x'$$, 'rewriting the audit trail');
select imoye_t.refused($$insert into imoye_audit_log (learner_id, action) values (imoye_t.id('1a'), 'forged')$$, 'forging an audit entry');
select imoye_t.refused($$select imoye_audit(imoye_t.id('1a'), 'forged', '{}')$$, 'forging an audit entry through the internal function');

-- ---- Removing someone ---------------------------------------------------------------
select imoye_remove_member((select id from support_team_members where invited_email = 'a3@imoye.example.invalid'));
select imoye_t.ok((select count(*) from imoye_audit_log where action = 'access_removed') = 1, 'removal is audited');
select imoye_t.login('a3');
select imoye_t.ok((select count(*) from imoye_my_learners()) = 0 and (select count(*) from imoye_daily_reports) = 0
  and (select count(*) from imoye_messages) = 0 and (select count(*) from imoye_threads) = 0,
  'a removed teacher reads nothing, chats included');
select imoye_t.refused($$insert into imoye_messages (id, thread_id, sender_id, body) values (imoye_t.id('55'), (select thread_id from imoye_thread_members limit 1), imoye_t.id('a3'), 'x')$$, 'a removed teacher posting');

-- Someone who also holds ANDA permissions keeps their ANDA row when removed from IMOYE.
select imoye_t.logout();
update support_team_members set permissions = array['view'] where invited_email = 'a4@imoye.example.invalid';
select imoye_t.login('a1');
select imoye_remove_member((select id from support_team_members where invited_email = 'a4@imoye.example.invalid'));
select imoye_t.ok((select imoye_role is null and status = 'active' from support_team_members where invited_email = 'a4@imoye.example.invalid'), 'the ANDA team row stays, without the IMOYE role');
select imoye_t.login('a4');
select imoye_t.ok(imoye_role(imoye_t.id('1a')) is null and (select count(*) from imoye_daily_reports) = 0, 'and IMOYE access is gone');

-- ---- A teacher deleting their account leaves the family's record ----------------------
select imoye_t.logout();
delete from auth.users where id = imoye_t.id('a4');
select imoye_t.ok((select count(*) from imoye_daily_reports where author_id is null) = 2, 'reports stay when their author''s account is deleted');

-- ---- Who the record is for (scripts/084) --------------------------------------------
select imoye_t.login('a3');
select imoye_t.ok((select record_for from imoye_learners where learner_id = imoye_t.id('1a')) = 'child', 'a team member can read who the record is for, and old rows are a child''s');
select imoye_t.no_effect($$update imoye_learners set record_for = 'self'$$, 'a teacher changing who the record is for');
select imoye_t.login('a1');
select imoye_t.refused($$update imoye_learners set record_for = 'self'$$, 'the owner changing who the record is for afterwards');
select imoye_t.refused($$update imoye_learners set held_because = null$$, 'the owner changing why they hold the record');
select imoye_t.logout();
do $$
declare bad text[] := array[
  $q$update public.imoye_learners set record_for = 'adult'$q$,
  $q$update public.imoye_learners set held_because = 'person_agreed'$q$,
  $q$update public.imoye_learners set record_for = 'adult', held_because = 'because'$q$,
  $q$update public.imoye_learners set record_for = 'pet'$q$];
  s text;
begin
  foreach s in array bad loop
    begin
      execute s;
    exception when check_violation then continue;
    end;
    raise exception 'FAIL: the table allowed: %', s;
  end loop;
  update public.imoye_learners set record_for = 'adult', held_because = 'family_agreed' where learner_id = imoye_t.id('1b');
  update public.imoye_learners set record_for = 'self', held_because = null where learner_id = imoye_t.id('1b');
end $$;

-- ---- Erasing a learner (ANDA does this with the service role) ------------------------
delete from learner_profiles where id = imoye_t.id('1a');
select imoye_t.ok((select count(*) from imoye_daily_reports) + (select count(*) from imoye_messages) + (select count(*) from imoye_parent_private)
  + (select count(*) from imoye_notifications) + (select count(*) from support_team_members where learner_id = imoye_t.id('1a')) = 0, 'deleting a learner removes their records');
select imoye_t.ok((select count(*) from imoye_learners) = 1, 'and leaves the other family alone');

delete from auth.users where id in (select imoye_t.id(u) from unnest(array['a1', 'a2', 'a3', 'a5', 'b1', 'c1']) u);
delete from imoye_audit_log where learner_id in (imoye_t.id('1a'), imoye_t.id('1b'));
reset search_path;
drop schema imoye_t cascade;
\echo 'IMOYE access checks passed.'
