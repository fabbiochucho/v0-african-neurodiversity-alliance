-- Integration checks for scripts/066, run in CI against the local Supabase.
\set ON_ERROR_STOP on

insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-0000000000c1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ci-parent-one@example.invalid', '{"first_name":"Ama","last_name":"One"}'),
  ('00000000-0000-4000-8000-0000000000c2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ci-parent-two@example.invalid', '{"first_name":"Kofi","last_name":"Two"}');

insert into public.learner_profiles (id, user_id, name, age) values
  ('00000000-0000-4000-8000-0000000000c3', '00000000-0000-4000-8000-0000000000c1', 'CI child', 7);

-- The owner invites a second parent with the Parent preset, which holds every permission.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000c1","role":"authenticated"}', false);
insert into public.support_team_members (id, learner_id, owner_id, learner_name, invited_email, role, permissions) values
  ('00000000-0000-4000-8000-0000000000c4', '00000000-0000-4000-8000-0000000000c3', '00000000-0000-4000-8000-0000000000c1',
   'CI child', 'ci-parent-two@example.invalid', 'parent',
   array['view', 'add_observation', 'log_progress', 'suggest_goal', 'approve', 'manage_plan', 'invite', 'export', 'generate_report']);

-- The second parent accepts. Before 066 this raised the under-18 error.
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000c2","role":"authenticated","email":"ci-parent-two@example.invalid"}', false);
do $$
begin
  if public.accept_support_team_invite('00000000-0000-4000-8000-0000000000c4') <> '00000000-0000-4000-8000-0000000000c3' then
    raise exception 'FAIL: accepting the invite did not return the learner';
  end if;
end;
$$;

-- They post in the community.
insert into public.community_posts (id, user_id, category, title, body) values
  ('00000000-0000-4000-8000-0000000000c5', '00000000-0000-4000-8000-0000000000c2', 'general', 'CI post', 'CI body');
reset role;
select set_config('request.jwt.claims', '', false);

do $$
begin
  if (select status from public.support_team_members where id = '00000000-0000-4000-8000-0000000000c4') <> 'active' then
    raise exception 'FAIL: the invite is not active after acceptance';
  end if;
end;
$$;

-- The under-18 rule itself still holds: someone other than the owner cannot hand out those permissions.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000c2","role":"authenticated"}', false);
do $$
begin
  begin
    insert into public.support_team_members (learner_id, owner_id, learner_name, invited_email, role, permissions) values
      ('00000000-0000-4000-8000-0000000000c3', '00000000-0000-4000-8000-0000000000c1', 'CI child', 'ci-other@example.invalid', 'teacher', array['view', 'approve']);
    raise exception 'FAIL: a non-owner granted approve for a child';
  exception when raise_exception then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
end;
$$;
select set_config('request.jwt.claims', '', false);

-- A signed-out visitor sees the first name of someone who has posted, and nothing for someone who hasn't.
set role anon;
do $$
declare names text;
begin
  select string_agg(first_name, ',') into names
  from public.community_author_names(array['00000000-0000-4000-8000-0000000000c1', '00000000-0000-4000-8000-0000000000c2']::uuid[]);
  if names is distinct from 'Kofi' then
    raise exception 'FAIL: community_author_names returned %', coalesce(names, '(nothing)');
  end if;
end;
$$;
reset role;

delete from public.community_posts where id = '00000000-0000-4000-8000-0000000000c5';
delete from auth.users where id in ('00000000-0000-4000-8000-0000000000c1', '00000000-0000-4000-8000-0000000000c2');
