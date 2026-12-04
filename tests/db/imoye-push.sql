-- Access checks for scripts/072 (IMOYE phone notification addresses).
-- Any failure raises 'FAIL: ...' and stops the run.
\set ON_ERROR_STOP on

insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data)
select ('00000000-0000-4000-8000-0000002e000' || n)::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
       'push' || n || '@imoye.example.invalid', '{"first_name":"CI","last_name":"push"}'::jsonb
from generate_series(1, 2) n;

do $$
declare
  u1 uuid := '00000000-0000-4000-8000-0000002e0001';
  u2 uuid := '00000000-0000-4000-8000-0000002e0002';
  n integer;
  refused boolean;
begin
  -- Person 1 turns notifications on.
  perform set_config('request.jwt.claims', json_build_object('sub', u1, 'role', 'authenticated')::text, false);
  set role authenticated;
  insert into public.imoye_push_tokens (token) values ('ExponentPushToken[ci-phone-1]');
  select count(*) into n from public.imoye_push_tokens;
  if n <> 1 then raise exception 'FAIL: a person should see their own phone (saw %)', n; end if;

  refused := false;
  begin
    insert into public.imoye_push_tokens (token) values ('not a push address');
  exception when check_violation then refused := true;
  end;
  if not refused then raise exception 'FAIL: a value that is not a push address was saved'; end if;

  -- Person 2 cannot see it, remove it, or register a phone under person 1's name.
  perform set_config('request.jwt.claims', json_build_object('sub', u2, 'role', 'authenticated')::text, false);
  select count(*) into n from public.imoye_push_tokens;
  if n <> 0 then raise exception 'FAIL: someone else''s phone is visible'; end if;
  delete from public.imoye_push_tokens;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: someone else''s phone was removed'; end if;
  refused := false;
  begin
    insert into public.imoye_push_tokens (user_id, token) values (u1, 'ExponentPushToken[ci-phone-2]');
  exception when insufficient_privilege then refused := true;
  end;
  if not refused then raise exception 'FAIL: a phone was registered under someone else''s name'; end if;

  -- Signed-out visitors get nothing.
  set role anon;
  refused := false;
  begin
    perform 1 from public.imoye_push_tokens;
  exception when insufficient_privilege then refused := true;
  end;
  if not refused then raise exception 'FAIL: signed-out visitors can read phone addresses'; end if;

  -- Person 1 turns notifications off.
  set role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', u1, 'role', 'authenticated')::text, false);
  delete from public.imoye_push_tokens where token = 'ExponentPushToken[ci-phone-1]';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL: a person could not remove their own phone'; end if;

  reset role;
  perform set_config('request.jwt.claims', '{"role":"service_role"}', false);
end $$;

-- Deleting the account removes the address with it.
insert into public.imoye_push_tokens (user_id, token) values ('00000000-0000-4000-8000-0000002e0001', 'ExponentPushToken[ci-phone-1]');
delete from auth.users where id in ('00000000-0000-4000-8000-0000002e0001', '00000000-0000-4000-8000-0000002e0002');
do $$
begin
  if exists (select 1 from public.imoye_push_tokens where token like 'ExponentPushToken[ci-%') then
    raise exception 'FAIL: a phone address outlived its account';
  end if;
end $$;
\echo 'IMOYE push checks passed.'
