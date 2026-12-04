-- Integration checks for scripts/069, run in CI against the local Supabase.
\set ON_ERROR_STOP on

insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-0000000000d1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ci-grant-one@example.invalid', '{"first_name":"Grant","last_name":"One"}'),
  ('00000000-0000-4000-8000-0000000000d2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ci-grant-two@example.invalid', '{"first_name":"Grant","last_name":"Two"}');

do $$
declare
  u1 constant uuid := '00000000-0000-4000-8000-0000000000d1';
  u2 constant uuid := '00000000-0000-4000-8000-0000000000d2';
begin
  if public.entitled_tier(u1) <> 'free' then raise exception 'FAIL: a new account should be free'; end if;

  -- A grant with no end date gives the plan, and the gates that read it follow.
  insert into public.plan_grants (id, user_id, tier, reason, granted_by) values
    ('00000000-0000-4000-8000-0000000000d3', u1, 'pro', 'CI: family pilot', 'ci@example.invalid');
  if public.entitled_tier(u1) <> 'pro' then raise exception 'FAIL: a current grant should give its plan'; end if;
  if not public.tier_allows(u1, 'pro') then raise exception 'FAIL: tier_allows should follow a grant'; end if;
  if public.entitled_tier(u2) <> 'free' then raise exception 'FAIL: a grant leaked to another account'; end if;

  -- The higher of two current grants wins.
  insert into public.plan_grants (id, user_id, tier, reason, granted_by, expires_at) values
    ('00000000-0000-4000-8000-0000000000d4', u1, 'institutional', 'CI: short trial', 'ci@example.invalid', now() + interval '1 day');
  if public.entitled_tier(u1) <> 'institutional' then raise exception 'FAIL: the higher grant should win'; end if;

  -- An expired grant stops counting; so does one a super admin ended.
  update public.plan_grants set expires_at = now() - interval '1 minute' where id = '00000000-0000-4000-8000-0000000000d4';
  if public.entitled_tier(u1) <> 'pro' then raise exception 'FAIL: an expired grant still counts'; end if;
  update public.plan_grants set ended_at = now(), ended_by = 'ci@example.invalid' where id = '00000000-0000-4000-8000-0000000000d3';
  if public.entitled_tier(u1) <> 'free' then raise exception 'FAIL: an ended grant still counts'; end if;

  -- Leave one current grant in place for the access checks below.
  insert into public.plan_grants (id, user_id, tier, reason, granted_by) values
    ('00000000-0000-4000-8000-0000000000d5', u1, 'premium', 'CI: for RLS check', 'ci@example.invalid');
end;
$$;

-- A signed-in user sees their own grants only, and cannot give themselves one or change one.
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000d2","role":"authenticated"}', false);
do $$
begin
  if (select count(*) from public.plan_grants) <> 0 then raise exception 'FAIL: a user can read another account''s grants'; end if;
  begin
    insert into public.plan_grants (user_id, tier, reason, granted_by) values ('00000000-0000-4000-8000-0000000000d2', 'pro', 'self grant', 'me');
    raise exception 'FAIL: a user gave themselves a plan';
  exception when insufficient_privilege then null;
  end;
end;
$$;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000d1","role":"authenticated"}', false);
do $$
begin
  if (select count(*) from public.plan_grants) <> 3 then raise exception 'FAIL: a user cannot read their own grants'; end if;
  begin
    update public.plan_grants set expires_at = null, ended_at = null;
    raise exception 'FAIL: a user extended their own grant';
  exception when insufficient_privilege then null;
  end;
end;
$$;
reset role;
select set_config('request.jwt.claims', '', false);

set role anon;
do $$
begin
  begin
    perform 1 from public.plan_grants limit 1;
    raise exception 'FAIL: a signed-out visitor can read plan grants';
  exception when insufficient_privilege then null;
  end;
end;
$$;
reset role;

delete from auth.users where id in ('00000000-0000-4000-8000-0000000000d1', '00000000-0000-4000-8000-0000000000d2');
