-- Isolation checks for the plan, support-team and entitlement scripts (003, 022, 028, 031, 032, 045),
-- run in CI against the local Supabase. Three real users, each acting through the authenticated
-- role with their own JWT claims: an owner, someone invited but not yet accepted, and a stranger.
\set ON_ERROR_STOP on

insert into auth.users (id, instance_id, aud, role, email) values
  ('00000000-0000-4000-8000-0000000001a0', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ci-iso-owner@example.invalid'),
  ('00000000-0000-4000-8000-0000000001b0', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ci-iso-invited@example.invalid'),
  ('00000000-0000-4000-8000-0000000001c0', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ci-iso-stranger@example.invalid');

insert into public.learner_profiles (id, user_id, name) values
  ('00000000-0000-4000-8000-0000000001a1', '00000000-0000-4000-8000-0000000001a0', 'CI isolation learner');
insert into public.ieps (id, learner_id, created_by, title) values
  ('00000000-0000-4000-8000-0000000001a2', '00000000-0000-4000-8000-0000000001a1', '00000000-0000-4000-8000-0000000001a0', 'CI isolation plan');
insert into public.iep_goals (id, iep_id, goal_text) values
  ('00000000-0000-4000-8000-0000000001a3', '00000000-0000-4000-8000-0000000001a2', 'CI isolation goal');
insert into public.iep_plan_items (iep_id, section, content) values
  ('00000000-0000-4000-8000-0000000001a2', 'accommodations', 'CI isolation item');
insert into public.support_team_members (learner_id, owner_id, learner_name, invited_email, role) values
  ('00000000-0000-4000-8000-0000000001a1', '00000000-0000-4000-8000-0000000001a0', 'CI isolation learner', 'ci-iso-invited@example.invalid', 'teacher');

-- ---- The stranger sees and changes nothing ------------------------------------------------
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000001c0","role":"authenticated","email":"ci-iso-stranger@example.invalid"}', false);

do $$
declare n int;
begin
  if (select count(*) from public.learner_profiles where id = '00000000-0000-4000-8000-0000000001a1') <> 0 then
    raise exception 'FAIL: a stranger can read another user''s learner';
  end if;
  if (select count(*) from public.ieps where id = '00000000-0000-4000-8000-0000000001a2') <> 0 then
    raise exception 'FAIL: a stranger can read another user''s plan';
  end if;
  if (select count(*) from public.iep_goals where iep_id = '00000000-0000-4000-8000-0000000001a2') <> 0 then
    raise exception 'FAIL: a stranger can read another user''s goals';
  end if;
  if (select count(*) from public.iep_plan_items where iep_id = '00000000-0000-4000-8000-0000000001a2') <> 0 then
    raise exception 'FAIL: a stranger can read another user''s plan items';
  end if;
  if (select count(*) from public.support_team_members where learner_id = '00000000-0000-4000-8000-0000000001a1') <> 0 then
    raise exception 'FAIL: a stranger can read another user''s support team';
  end if;

  begin
    insert into public.iep_goals (iep_id, goal_text) values ('00000000-0000-4000-8000-0000000001a2', 'planted');
    raise exception 'FAIL: a stranger added a goal to another user''s plan';
  exception when insufficient_privilege then null;
  end;

  update public.iep_goals set goal_text = 'changed' where id = '00000000-0000-4000-8000-0000000001a3';
  get diagnostics n = row_count;
  if n <> 0 then
    raise exception 'FAIL: a stranger changed another user''s goal';
  end if;
end;
$$;

-- ---- Someone invited but not yet accepted sees the invite, not the record -------------------
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000001b0","role":"authenticated","email":"ci-iso-invited@example.invalid"}', false);

do $$
begin
  if (select count(*) from public.support_team_members where learner_id = '00000000-0000-4000-8000-0000000001a1') <> 1 then
    raise exception 'FAIL: an invited person cannot see their own invitation';
  end if;
  if (select count(*) from public.learner_profiles where id = '00000000-0000-4000-8000-0000000001a1') <> 0 then
    raise exception 'FAIL: a pending invitation already opens the learner''s record';
  end if;
  if (select count(*) from public.iep_goals where iep_id = '00000000-0000-4000-8000-0000000001a2') <> 0 then
    raise exception 'FAIL: a pending invitation already opens the learner''s goals';
  end if;
end;
$$;

-- ---- The owner cannot give themself a paid plan ---------------------------------------------
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000001a0","role":"authenticated","email":"ci-iso-owner@example.invalid"}', false);

do $$
declare blocked boolean;
begin
  if public.entitled_tier('00000000-0000-4000-8000-0000000001a0') <> 'free' then
    raise exception 'FAIL: a new account is not on the free plan';
  end if;

  -- Free allows one learner.
  blocked := false;
  begin
    insert into public.learner_profiles (user_id, name) values ('00000000-0000-4000-8000-0000000001a0', 'CI second learner');
  exception when raise_exception then blocked := true;
  end;
  if not blocked then
    raise exception 'FAIL: the free plan allowed a second learner';
  end if;

  -- A subscription can only be created pending.
  begin
    insert into public.subscriptions (user_id, tier, status, renewal_date)
      values ('00000000-0000-4000-8000-0000000001a0', 'pro', 'active', now() + interval '30 days');
    raise exception 'FAIL: a user created an active subscription for themself';
  exception when insufficient_privilege then null;
  end;

  insert into public.subscriptions (id, user_id, tier, status)
    values ('00000000-0000-4000-8000-0000000001a4', '00000000-0000-4000-8000-0000000001a0', 'premium', 'pending');

  -- ...and its owner cannot switch it on. Users have no update access at all (012), and 022's
  -- trigger refuses if they ever get it back: either way the row must stay pending.
  begin
    update public.subscriptions set status = 'active', renewal_date = now() + interval '30 days'
      where id = '00000000-0000-4000-8000-0000000001a4';
  exception when raise_exception or insufficient_privilege then null;
  end;
  if (select status from public.subscriptions where id = '00000000-0000-4000-8000-0000000001a4') <> 'pending' then
    raise exception 'FAIL: a user switched on their own subscription';
  end if;

  -- Users cannot write payment records at all.
  blocked := false;
  begin
    insert into public.payment_transactions (subscription_id, transaction_id, amount, status)
      values ('00000000-0000-4000-8000-0000000001a4', 'ci-iso-forged', 4.99, 'successful');
  exception when insufficient_privilege then blocked := true;
  end;
  if not blocked then
    raise exception 'FAIL: a user wrote their own payment record';
  end if;
end;
$$;

-- ---- The server (service role) activates it; an active plan alone is not enough ------------
reset role;
select set_config('request.jwt.claims', '{"role":"service_role"}', false);

update public.subscriptions set status = 'active', renewal_date = now() + interval '30 days'
  where id = '00000000-0000-4000-8000-0000000001a4';
do $$
begin
  if public.entitled_tier('00000000-0000-4000-8000-0000000001a0') <> 'free' then
    raise exception 'FAIL: an active subscription with no successful payment gave a paid plan';
  end if;
end;
$$;

insert into public.payment_transactions (subscription_id, transaction_id, amount, status)
  values ('00000000-0000-4000-8000-0000000001a4', 'ci-iso-paid', 4.99, 'successful');
do $$
begin
  if public.entitled_tier('00000000-0000-4000-8000-0000000001a0') <> 'premium' then
    raise exception 'FAIL: a paid, active subscription did not give Premium';
  end if;
end;
$$;

-- Premium allows a second learner, as the owner.
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000001a0","role":"authenticated","email":"ci-iso-owner@example.invalid"}', false);
insert into public.learner_profiles (user_id, name) values ('00000000-0000-4000-8000-0000000001a0', 'CI second learner');

-- ---- Clean up ---------------------------------------------------------------------------------
reset role;
select set_config('request.jwt.claims', '{"role":"service_role"}', false);
-- Plans first: ieps.created_by has no cascade.
delete from public.ieps where id = '00000000-0000-4000-8000-0000000001a2';
delete from public.subscriptions where id = '00000000-0000-4000-8000-0000000001a4';
delete from auth.users where id in (
  '00000000-0000-4000-8000-0000000001a0', '00000000-0000-4000-8000-0000000001b0', '00000000-0000-4000-8000-0000000001c0'
);
select set_config('request.jwt.claims', '', false);
