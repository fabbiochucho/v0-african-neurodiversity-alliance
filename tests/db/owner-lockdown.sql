-- Integration checks for scripts/065, run in CI against the local Supabase: two real users, each
-- acting through the authenticated role with their own JWT claims.
\set ON_ERROR_STOP on

insert into auth.users (id, instance_id, aud, role, email) values
  ('00000000-0000-4000-8000-00000000000a', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ci-owner-a@example.invalid'),
  ('00000000-0000-4000-8000-00000000000b', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ci-owner-b@example.invalid');

insert into public.learner_profiles (id, user_id, name) values
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-00000000000a', 'CI learner A'),
  ('00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-00000000000b', 'CI learner B');
insert into public.ieps (id, learner_id, created_by, title) values
  ('00000000-0000-4000-8000-0000000000b2', '00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-00000000000b', 'CI plan B');

-- Everything below is user B.
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated"}', false);

do $$
declare n int;
begin
  -- B cannot see A's learner.
  if (select count(*) from public.learner_profiles where id = '00000000-0000-4000-8000-0000000000a1') <> 0 then
    raise exception 'FAIL: user B can read user A''s learner';
  end if;

  -- B cannot take A's email, a role or an organisation on their own profile; other fields still save.
  update public.profiles
    set email = 'ci-owner-a@example.invalid', role = 'admin', first_name = 'Changed'
    where id = '00000000-0000-4000-8000-00000000000b';
  if (select email || '/' || role || '/' || first_name from public.profiles where id = '00000000-0000-4000-8000-00000000000b')
     <> 'ci-owner-b@example.invalid/user/Changed' then
    raise exception 'FAIL: a user changed their own profile email or role';
  end if;

  -- B cannot move their own plan onto A's learner.
  begin
    update public.ieps set learner_id = '00000000-0000-4000-8000-0000000000a1' where id = '00000000-0000-4000-8000-0000000000b2';
    raise exception 'FAIL: a plan was moved onto another user''s learner';
  exception when insufficient_privilege then null;
  end;

  -- B can still edit their own plan.
  update public.ieps set title = 'CI plan B, edited' where id = '00000000-0000-4000-8000-0000000000b2';
  get diagnostics n = row_count;
  if n <> 1 then
    raise exception 'FAIL: an owner can no longer edit their own plan';
  end if;

  -- B cannot pin their own community post.
  begin
    insert into public.community_posts (user_id, category, title, body, is_pinned)
      values ('00000000-0000-4000-8000-00000000000b', 'general', 'CI', 'CI', true);
    raise exception 'FAIL: an author pinned their own post';
  exception when insufficient_privilege then null;
  end;
end;
$$;

reset role;
select set_config('request.jwt.claims', '', false);

-- A changed sign-in email reaches the profile.
update auth.users set email = 'ci-owner-b2@example.invalid' where id = '00000000-0000-4000-8000-00000000000b';
do $$
begin
  if (select email from public.profiles where id = '00000000-0000-4000-8000-00000000000b') <> 'ci-owner-b2@example.invalid' then
    raise exception 'FAIL: profile email did not follow the sign-in email';
  end if;
end;
$$;

-- Plans first: ieps.created_by has no cascade, so deleting the user with a plan still attached is refused.
delete from public.ieps where id = '00000000-0000-4000-8000-0000000000b2';
delete from auth.users where id in ('00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-00000000000b');
