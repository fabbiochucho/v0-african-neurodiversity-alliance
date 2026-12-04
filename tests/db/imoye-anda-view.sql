-- Access checks for scripts/073 (the IMOYE team reading a summary of the ANDA record).
-- Any failure raises 'FAIL: ...' and stops the run.
-- p = the parent who holds the record, t = a class teacher on the team, o = an outsider.
\set ON_ERROR_STOP on

drop schema if exists anda_view_t cascade;
create schema anda_view_t;
grant usage on schema anda_view_t to authenticated;
create function anda_view_t.id(p text) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-0000003e00' || p)::uuid $$;
create function anda_view_t.login(p text) returns void language sql as $$
  select set_config('role', 'authenticated', false),
         set_config('request.jwt.claims', json_build_object('sub', anda_view_t.id(p), 'role', 'authenticated', 'email', 'view' || p || '@imoye.example.invalid')::text, false);
$$;
create function anda_view_t.logout() returns void language sql as $$
  select set_config('request.jwt.claims', '{"role":"service_role"}', false), set_config('role', 'none', false);
$$;
create function anda_view_t.ok(p_cond boolean, p_msg text) returns void language plpgsql as $$
begin
  if p_cond is not true then raise exception 'FAIL: %', p_msg; end if;
end;
$$;
grant execute on all functions in schema anda_view_t to authenticated;

insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data)
select anda_view_t.id(u), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'view' || u || '@imoye.example.invalid',
       '{"first_name":"CI","last_name":"view"}'::jsonb
from unnest(array['a1', 'a2', 'a3']) u;

-- The parent's ANDA record: one approved goal with a check-in, one draft goal, one screening summary, one other record.
insert into public.learner_profiles (id, user_id, name) values (anda_view_t.id('01'), anda_view_t.id('a1'), 'Learner V');
insert into public.ieps (id, learner_id, created_by, title) values (anda_view_t.id('02'), anda_view_t.id('01'), anda_view_t.id('a1'), 'Plan');
insert into public.iep_goals (id, iep_id, goal_text, approval_status) values
  (anda_view_t.id('03'), anda_view_t.id('02'), 'Approved goal', 'approved'),
  (anda_view_t.id('04'), anda_view_t.id('02'), 'Draft goal', 'draft');
insert into public.progress_logs (goal_id, logged_by, rating, notes, logged_date) values (anda_view_t.id('03'), anda_view_t.id('a1'), 4, 'PRIVATE NOTE', '2026-12-01');
insert into public.learner_records (learner_id, created_by, kind, record_type, title, fields) values
  (anda_view_t.id('01'), anda_view_t.id('a1'), 'assessment', 'neurafiki_assessment', 'NeuRafiki assessment', '{"summary":"SCREENING SUMMARY"}'),
  (anda_view_t.id('01'), anda_view_t.id('a1'), 'professional_input', 'diagnosis', 'Diagnosis letter', '{"summary":"OTHER RECORD"}');

select anda_view_t.login('a1');
insert into public.imoye_learners (learner_id) values (anda_view_t.id('01'));
select public.imoye_invite(anda_view_t.id('01'), 'viewa2@imoye.example.invalid', 'class_teacher');
select anda_view_t.login('a2');
select public.accept_support_team_invite((select id from public.support_team_members where learner_id = anda_view_t.id('01')));

-- Nothing is shared until the parent says so.
do $$
declare j jsonb := public.anda_for_imoye_summary(anda_view_t.id('01'));
begin
  perform anda_view_t.ok(j->>'can_change' = 'false' and j->'goals' = 'null'::jsonb and j->'screening' = 'null'::jsonb, 'a teacher sees nothing of the ANDA record before the parent shares it');
  begin
    perform public.anda_for_imoye_share(anda_view_t.id('01'), true, true);
    raise exception 'FAIL: a teacher switched sharing on';
  exception when raise_exception then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
end $$;
select anda_view_t.ok((select count(*) from public.iep_goals) = 0 and (select count(*) from public.learner_records) = 0, 'the ANDA tables themselves stay closed to the teacher');

-- The parent always sees their own, and can switch the plan on by itself.
select anda_view_t.login('a1');
do $$
declare j jsonb := public.anda_for_imoye_summary(anda_view_t.id('01'));
begin
  perform anda_view_t.ok(j->>'can_change' = 'true' and jsonb_array_length(j->'goals') = 1 and jsonb_array_length(j->'screening') = 1, 'the parent sees the summary of their own record');
end $$;
select public.anda_for_imoye_share(anda_view_t.id('01'), true, false);

select anda_view_t.login('a2');
do $$
declare j jsonb := public.anda_for_imoye_summary(anda_view_t.id('01'));
begin
  perform anda_view_t.ok(jsonb_array_length(j->'goals') = 1 and j->'goals'->0->>'goal' = 'Approved goal', 'with the plan shared, the teacher sees approved goals only');
  perform anda_view_t.ok(j->'goals'->0->>'last_rating' = '4' and j->'goals'->0->>'check_ins' = '1', 'and how each goal is going');
  perform anda_view_t.ok(j::text not like '%PRIVATE NOTE%', 'but never a progress note');
  perform anda_view_t.ok(j->'screening' = 'null'::jsonb, 'and not the screening summary, which is a separate switch');
end $$;

select anda_view_t.login('a1');
select public.anda_for_imoye_share(anda_view_t.id('01'), false, true);
select anda_view_t.login('a2');
do $$
declare j jsonb := public.anda_for_imoye_summary(anda_view_t.id('01'));
begin
  perform anda_view_t.ok(j->'goals' = 'null'::jsonb, 'switching the plan off hides it again');
  perform anda_view_t.ok(jsonb_array_length(j->'screening') = 1 and j->'screening'->0->>'summary' = 'SCREENING SUMMARY', 'the screening switch shows NeuRafiki summaries only');
  perform anda_view_t.ok(j::text not like '%OTHER RECORD%', 'never other records');
end $$;

-- Someone who is not on the team gets nothing, switched on or not.
select anda_view_t.login('a3');
select anda_view_t.ok(public.anda_for_imoye_summary(anda_view_t.id('01')) is null, 'an outsider gets nothing');

-- Each read by the teacher, and each change by the parent, is in the audit trail.
select anda_view_t.logout();
select anda_view_t.ok((select count(*) from public.imoye_audit_log where learner_id = anda_view_t.id('01') and action = 'anda_record_viewed' and actor_id = anda_view_t.id('a2')) = 2, 'the teacher''s two reads of shared data are recorded');
select anda_view_t.ok((select count(*) from public.imoye_audit_log where learner_id = anda_view_t.id('01') and action = 'anda_sharing_changed') = 2, 'the parent''s changes are recorded');

delete from public.learner_profiles where id = anda_view_t.id('01');
delete from auth.users where id in (select anda_view_t.id(u) from unnest(array['a1', 'a2', 'a3']) u);
delete from public.imoye_audit_log where learner_id = anda_view_t.id('01');
drop schema anda_view_t cascade;
\echo 'IMOYE ANDA-view checks passed.'
