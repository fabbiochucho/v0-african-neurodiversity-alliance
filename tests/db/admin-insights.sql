-- Integration checks for scripts/071, run in CI against the local Supabase.
\set ON_ERROR_STOP on

insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-0000000000e1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ci-insight-one@example.invalid', '{"first_name":"Insight","last_name":"One"}'),
  ('00000000-0000-4000-8000-0000000000e2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ci-insight-two@example.invalid', '{"first_name":"Insight","last_name":"Two"}');
insert into public.community_posts (id, user_id, category, title, body) values
  ('00000000-0000-4000-8000-0000000000e3', '00000000-0000-4000-8000-0000000000e1', 'general', 'CI post', 'CI body');
insert into public.data_requests (id, kind, requester_email, due_on, created_by) values
  ('00000000-0000-4000-8000-0000000000e4', 'access', 'ci-insight-one@example.invalid', current_date + 30, 'ci@example.invalid');

-- The staff numbers have the shape the pages read, and count the rows above.
do $$
declare
  a jsonb := public.admin_analytics(30);
begin
  if not a ?& array['cohort', 'signed_in', 'activity', 'by_language', 'by_role', 'by_learner_country', 'signups'] then
    raise exception 'FAIL: admin_analytics is missing a section: %', a;
  end if;
  if (a -> 'cohort' ->> 'signed_up')::int < 2 then raise exception 'FAIL: admin_analytics did not count the new accounts'; end if;
  if (a -> 'activity' ->> 'community_posts')::int < 1 then raise exception 'FAIL: admin_analytics did not count the new post'; end if;
  if (public.admin_analytics(null) -> 'cohort' ->> 'signed_up')::int < 2 then raise exception 'FAIL: all-time analytics lost accounts'; end if;
  perform * from public.admin_revenue_by_month();
end;
$$;

-- A signed-in user can report a post once, as themselves, and can read only their own report.
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e2","role":"authenticated"}', false);
do $$
begin
  begin
    insert into public.community_reports (post_id, reporter_id) values ('00000000-0000-4000-8000-0000000000e3', '00000000-0000-4000-8000-0000000000e1');
    raise exception 'FAIL: a user reported a post in someone else''s name';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.community_reports (post_id, reporter_id, handled_at, handled_by)
      values ('00000000-0000-4000-8000-0000000000e3', '00000000-0000-4000-8000-0000000000e2', now(), 'me');
    raise exception 'FAIL: a user filed a report already marked handled';
  exception when insufficient_privilege then null;
  end;
  insert into public.community_reports (post_id, reporter_id) values ('00000000-0000-4000-8000-0000000000e3', '00000000-0000-4000-8000-0000000000e2');
  begin
    insert into public.community_reports (post_id, reporter_id) values ('00000000-0000-4000-8000-0000000000e3', '00000000-0000-4000-8000-0000000000e2');
    raise exception 'FAIL: a user reported the same post twice';
  exception when unique_violation then null;
  end;
  begin
    update public.community_reports set handled_at = now();
    raise exception 'FAIL: a user closed a report';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from public.community_reports;
    raise exception 'FAIL: a user deleted a report';
  exception when insufficient_privilege then null;
  end;

  -- Staff-only things are closed to signed-in users.
  begin
    perform 1 from public.data_requests limit 1;
    raise exception 'FAIL: a user can read the data requests register';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.admin_analytics(30);
    raise exception 'FAIL: a user can run admin_analytics';
  exception when insufficient_privilege then null;
  end;
  begin
    perform * from public.admin_revenue_by_month();
    raise exception 'FAIL: a user can run admin_revenue_by_month';
  exception when insufficient_privilege then null;
  end;
end;
$$;
-- The post's author cannot see who reported it.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e1","role":"authenticated"}', false);
do $$
begin
  if (select count(*) from public.community_reports) <> 0 then raise exception 'FAIL: a user can read another person''s report'; end if;
end;
$$;
reset role;
select set_config('request.jwt.claims', '{"role":"service_role"}', false);

set role anon;
do $$
begin
  begin
    perform 1 from public.community_reports limit 1;
    raise exception 'FAIL: a signed-out visitor can read reports';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from public.data_requests limit 1;
    raise exception 'FAIL: a signed-out visitor can read data requests';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.admin_analytics(30);
    raise exception 'FAIL: a signed-out visitor can run admin_analytics';
  exception when insufficient_privilege then null;
  end;
end;
$$;
reset role;

-- A closed request must carry its closing time; removing a post removes its reports.
do $$
begin
  begin
    update public.data_requests set status = 'done' where id = '00000000-0000-4000-8000-0000000000e4';
    raise exception 'FAIL: a request was closed without a closing time';
  exception when check_violation then null;
  end;
  delete from public.community_posts where id = '00000000-0000-4000-8000-0000000000e3';
  if exists (select 1 from public.community_reports where post_id = '00000000-0000-4000-8000-0000000000e3') then
    raise exception 'FAIL: reports outlived their post';
  end if;
end;
$$;

delete from public.data_requests where id = '00000000-0000-4000-8000-0000000000e4';
delete from auth.users where id in ('00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-0000000000e2');
