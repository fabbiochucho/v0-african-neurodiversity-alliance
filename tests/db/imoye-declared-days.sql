-- Access checks for scripts/081 (days a government declares, entered by ANDA staff).
-- Any failure raises 'FAIL: ...' and stops the run.
-- a1 = a parent with an IMOYE learner, a3 = an outsider with no learner.
\set ON_ERROR_STOP on

drop schema if exists decl_t cascade;
create schema decl_t;
grant usage on schema decl_t to anon, authenticated;
create function decl_t.id(p text) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-0000008100' || p)::uuid $$;
create function decl_t.login(p text) returns void language sql as $$
  select set_config('role', 'authenticated', false),
         set_config('request.jwt.claims', json_build_object('sub', decl_t.id(p), 'role', 'authenticated', 'email', 'decl' || p || '@imoye.example.invalid')::text, false);
$$;
create function decl_t.logout() returns void language sql as $$
  select set_config('request.jwt.claims', '{"role":"service_role"}', false), set_config('role', 'none', false);
$$;
create function decl_t.ok(p_cond boolean, p_msg text) returns void language plpgsql as $$
begin
  if p_cond is not true then raise exception 'FAIL: %', p_msg; end if;
end;
$$;
create function decl_t.refused(p_sql text, p_msg text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when raise_exception or insufficient_privilege or check_violation or unique_violation then return;
  end;
  raise exception 'FAIL: % was allowed', p_msg;
end;
$$;
grant execute on all functions in schema decl_t to anon, authenticated;

insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data)
select decl_t.id(u), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'decl' || u || '@imoye.example.invalid',
       '{"first_name":"CI","last_name":"declared"}'::jsonb
from unnest(array['a1', 'a3']) u;
insert into public.learner_profiles (id, user_id, name) values (decl_t.id('01'), decl_t.id('a1'), 'Learner G');
select decl_t.login('a1');
insert into public.imoye_learners (learner_id) values (decl_t.id('01'));
select decl_t.logout();

-- Staff (the service role) enter a day; the table refuses a bad country, a link that is not https, and the same day twice.
insert into public.imoye_declared_days (country, day, name, announced_by, source_url, entered_by)
values ('NG', '2031-01-25', 'Eid al-Fitr', 'Federal Ministry of Interior', 'https://example.invalid/notice', 'staff@anda.example.invalid');
select decl_t.refused($$insert into public.imoye_declared_days (country, day, name, announced_by) values ('Nigeria', '2031-01-26', 'Eid', 'x')$$, 'a country that is not a two-letter code');
select decl_t.refused($$insert into public.imoye_declared_days (country, day, name, announced_by, source_url) values ('NG', '2031-01-26', 'Eid', 'x', 'http://example.invalid')$$, 'a link that is not https');
select decl_t.refused($$insert into public.imoye_declared_days (country, day, name, announced_by) values ('NG', '2031-01-26', 'Eid', '  ')$$, 'a day with nobody named as announcing it');
select decl_t.refused($$insert into public.imoye_declared_days (country, day, name, announced_by) values ('NG', '2031-01-25', 'eid al-fitr', 'x')$$, 'the same day twice');

-- Someone on an IMOYE team reads the day, but not who entered it, and cannot write.
select decl_t.login('a1');
select decl_t.ok((select count(*) from public.imoye_declared_days where country = 'NG' and day = '2031-01-25' and name = 'Eid al-Fitr') = 1, 'a parent with an IMOYE learner reads the day');
select decl_t.refused($$select entered_by from public.imoye_declared_days$$, 'a parent reading who entered a day');
select decl_t.refused($$insert into public.imoye_declared_days (country, day, name, announced_by) values ('NG', '2031-03-01', 'By a parent', 'x')$$, 'a parent adding a day');
select decl_t.refused($$update public.imoye_declared_days set day = '2031-01-26'$$, 'a parent changing a day');
select decl_t.refused($$delete from public.imoye_declared_days$$, 'a parent deleting days');
-- An outsider sees nothing; a signed-out visitor is refused.
select decl_t.login('a3');
select decl_t.ok((select count(*) from public.imoye_declared_days) = 0, 'an outsider sees no days');
select decl_t.logout();
set role anon;
select decl_t.refused($$select count(*) from public.imoye_declared_days$$, 'a signed-out visitor reading the days');
reset role;

delete from public.imoye_declared_days where day between '2031-01-01' and '2031-12-31';
delete from public.learner_profiles where id = decl_t.id('01');
delete from auth.users where id in (select decl_t.id(u) from unnest(array['a1', 'a3']) u);
delete from public.imoye_audit_log where learner_id = decl_t.id('01');
drop schema decl_t cascade;
\echo 'IMOYE declared days checks passed.'
