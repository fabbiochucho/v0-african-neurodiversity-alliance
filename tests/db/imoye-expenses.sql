-- Access checks for scripts/076 (a family's private record of spending).
-- Any failure raises 'FAIL: ...' and stops the run.
-- a1 = a parent, a2 = a class teacher on the team, a3 = an outsider.
\set ON_ERROR_STOP on

drop schema if exists exp_t cascade;
create schema exp_t;
grant usage on schema exp_t to authenticated;
create function exp_t.id(p text) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-0000005e00' || p)::uuid $$;
create function exp_t.login(p text) returns void language sql as $$
  select set_config('role', 'authenticated', false),
         set_config('request.jwt.claims', json_build_object('sub', exp_t.id(p), 'role', 'authenticated', 'email', 'exp' || p || '@imoye.example.invalid')::text, false);
$$;
create function exp_t.logout() returns void language sql as $$
  select set_config('request.jwt.claims', '{"role":"service_role"}', false), set_config('role', 'none', false);
$$;
create function exp_t.ok(p_cond boolean, p_msg text) returns void language plpgsql as $$
begin
  if p_cond is not true then raise exception 'FAIL: %', p_msg; end if;
end;
$$;
grant execute on all functions in schema exp_t to authenticated;

insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data)
select exp_t.id(u), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'exp' || u || '@imoye.example.invalid',
       '{"first_name":"CI","last_name":"exp"}'::jsonb
from unnest(array['a1', 'a2', 'a3']) u;
insert into public.learner_profiles (id, user_id, name) values (exp_t.id('01'), exp_t.id('a1'), 'Learner E');

select exp_t.login('a1');
insert into public.imoye_learners (learner_id) values (exp_t.id('01'));
select public.imoye_invite(exp_t.id('01'), 'expa2@imoye.example.invalid', 'class_teacher');
insert into public.imoye_expenses (learner_id, spent_on, amount, category, note) values (exp_t.id('01'), '2026-12-01', 15000, 'therapy', 'Speech session');
select exp_t.ok((select count(*) from public.imoye_expenses where learner_id = exp_t.id('01')) = 1, 'the parent sees their entry');

-- A teacher on the team sees nothing and cannot add or remove.
select exp_t.login('a2');
select public.accept_support_team_invite((select id from public.support_team_members where learner_id = exp_t.id('01')));
select exp_t.ok((select count(*) from public.imoye_expenses) = 0, 'a teacher sees no spending');
delete from public.imoye_expenses where learner_id = exp_t.id('01');
do $$
begin
  insert into public.imoye_expenses (learner_id, spent_on, amount, category) values (exp_t.id('01'), '2026-12-02', 10, 'books');
  raise exception 'FAIL: a teacher added an expense';
exception when insufficient_privilege then null;
end $$;

-- An outsider sees nothing.
select exp_t.login('a3');
select exp_t.ok((select count(*) from public.imoye_expenses) = 0, 'an outsider sees no spending');

-- The parent's entry is still there, and the parent can remove it.
select exp_t.login('a1');
select exp_t.ok((select count(*) from public.imoye_expenses where learner_id = exp_t.id('01')) = 1, 'the teacher''s delete touched nothing');
delete from public.imoye_expenses where learner_id = exp_t.id('01');
select exp_t.ok((select count(*) from public.imoye_expenses where learner_id = exp_t.id('01')) = 0, 'the parent removed it');

-- Receipts (scripts/077): a parent stores one under the learner; a teacher cannot see or add one.
insert into storage.objects (bucket_id, name, owner) values ('imoye-receipts', exp_t.id('01') || '/r1.jpg', exp_t.id('a1'));
insert into public.imoye_expenses (learner_id, spent_on, amount, category, receipt_path) values (exp_t.id('01'), '2026-12-03', 500, 'books', exp_t.id('01') || '/r1.jpg');
do $$
begin
  insert into public.imoye_expenses (learner_id, spent_on, amount, category, receipt_path) values (exp_t.id('01'), '2026-12-03', 500, 'books', exp_t.id('a3') || '/r9.jpg');
  raise exception 'FAIL: an entry pointed at a receipt outside its learner''s folder';
exception when check_violation then null;
end $$;
select exp_t.login('a2');
select exp_t.ok((select count(*) from storage.objects where bucket_id = 'imoye-receipts') = 0, 'a teacher sees no receipt');
do $$
begin
  insert into storage.objects (bucket_id, name, owner) values ('imoye-receipts', exp_t.id('01') || '/r2.jpg', exp_t.id('a2'));
  raise exception 'FAIL: a teacher stored a receipt';
exception when insufficient_privilege then null;
end $$;
select exp_t.login('a1');
select exp_t.ok((select count(*) from storage.objects where bucket_id = 'imoye-receipts' and name like exp_t.id('01') || '/%') = 1, 'the parent sees the receipt');

select exp_t.logout();
-- Supabase refuses a plain delete here; this setting is its own switch for clean-up.
select set_config('storage.allow_delete_query', 'true', false);
delete from storage.objects where bucket_id = 'imoye-receipts' and name like exp_t.id('01') || '/%';
delete from public.learner_profiles where id = exp_t.id('01');
delete from auth.users where id in (select exp_t.id(u) from unnest(array['a1', 'a2', 'a3']) u);
delete from public.imoye_audit_log where learner_id = exp_t.id('01');
drop schema exp_t cascade;
\echo 'IMOYE expense checks passed.'
