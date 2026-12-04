-- Admin panel: analytics by period, revenue by month, a safeguarding queue for
-- reported community posts, and a log of data requests. Safe to run more than once.

-- ---- 1. Analytics for a period (counts only, no personal data) ---------------------
-- p_days: how far back to look; null means all time. Read by /admin/analytics
-- with the service role.
--   cohort   people who signed up in the period, and how far each got (at any time since)
--   activity people who did each thing in the period
--   signed_in from auth's last sign-in time, which only moves when someone signs in
--            again, so it undercounts people who stay signed in
create or replace function public.admin_analytics(p_days integer default 30)
returns jsonb
language sql stable security definer set search_path = public as $$
  with
    since as (select case when p_days is null then '-infinity'::timestamptz else now() - make_interval(days => p_days) end as t),
    users as (
      select p.id, p.created_at, p.language, p.role, u.email_confirmed_at, u.last_sign_in_at
      from public.profiles p join auth.users u on u.id = p.id
    ),
    cohort as (select * from users where created_at > (select t from since)),
    with_learner as (select distinct user_id from public.learner_profiles),
    with_goal as (
      select distinct lp.user_id
      from public.iep_goals g join public.ieps i on i.id = g.iep_id join public.learner_profiles lp on lp.id = i.learner_id
    ),
    with_checkin as (select distinct logged_by as user_id from public.progress_logs),
    -- ponytail: one entitled_tier() call per account; join the plan tables directly if this gets slow
    with_plan as (select id as user_id from users where public.entitled_tier(id) <> 'free')
  select jsonb_build_object(
    'cohort', jsonb_build_object(
      'signed_up', (select count(*) from cohort),
      'confirmed', (select count(*) from cohort where email_confirmed_at is not null),
      'added_learner', (select count(*) from cohort c where exists (select 1 from with_learner w where w.user_id = c.id)),
      'set_goal', (select count(*) from cohort c where exists (select 1 from with_goal w where w.user_id = c.id)),
      'logged_checkin', (select count(*) from cohort c where exists (select 1 from with_checkin w where w.user_id = c.id)),
      'on_a_plan', (select count(*) from cohort c where exists (select 1 from with_plan w where w.user_id = c.id))
    ),
    'signed_in', jsonb_build_object(
      'today', (select count(*) from users where last_sign_in_at > now() - interval '1 day'),
      'week', (select count(*) from users where last_sign_in_at > now() - interval '7 days'),
      'month', (select count(*) from users where last_sign_in_at > now() - interval '30 days'),
      -- Came back: signed in during the period, a day or more after signing up.
      'returned', (select count(*) from users where last_sign_in_at > (select t from since) and last_sign_in_at > created_at + interval '1 day')
    ),
    'activity', jsonb_build_object(
      'checkins', (select count(*) from public.progress_logs where created_at > (select t from since)),
      'people_checking_in', (select count(distinct logged_by) from public.progress_logs where created_at > (select t from since)),
      'learners_added', (select count(*) from public.learner_profiles where created_at > (select t from since)),
      'community_posts', (select count(*) from public.community_posts where created_at > (select t from since)),
      'community_replies', (select count(*) from public.community_replies where created_at > (select t from since)),
      'expert_questions', (select count(*) from public.expert_questions where created_at > (select t from since))
    ),
    'by_language', coalesce((
      select jsonb_object_agg(k, n) from (select coalesce(language, 'not set') k, count(*) n from users group by 1) x), '{}'::jsonb),
    'by_role', coalesce((
      select jsonb_object_agg(k, n) from (select coalesce(role, 'not set') k, count(*) n from users group by 1) x), '{}'::jsonb),
    -- Accounts with at least one learner in that country.
    'by_learner_country', coalesce((
      select jsonb_object_agg(k, n) from (
        select coalesce(nullif(trim(country), ''), 'not set') k, count(distinct user_id) n from public.learner_profiles group by 1
      ) x), '{}'::jsonb),
    'signups', coalesce((
      select jsonb_agg(jsonb_build_object('week', w, 'n', n) order by w)
      from (
        select date_trunc('week', created_at)::date as w, count(*) n
        from users where created_at > greatest((select t from since), now() - interval '52 weeks') group by 1
      ) x), '[]'::jsonb)
  );
$$;

revoke execute on function public.admin_analytics(integer) from public, anon, authenticated;
grant execute on function public.admin_analytics(integer) to service_role;

-- ---- 2. Money received per month, last 12 months -----------------------------------
-- kind is the plan (premium, pro, institutional) or 'donation'.
create or replace function public.admin_revenue_by_month()
returns table (month date, currency text, kind text, payments bigint, paid numeric, refunded numeric)
language sql stable security definer set search_path = public as $$
  select date_trunc('month', t.created_at)::date,
         coalesce(t.currency, 'USD'),
         case when t.purpose = 'donation' then 'donation' else coalesce(s.tier, 'plan') end,
         count(*),
         coalesce(sum(t.amount), 0),
         coalesce(sum(t.refund_amount), 0)
  from public.payment_transactions t left join public.subscriptions s on s.id = t.subscription_id
  where t.status = 'successful' and t.created_at > date_trunc('month', now()) - interval '11 months'
  group by 1, 2, 3
  order by 1 desc, 2, 3;
$$;

revoke execute on function public.admin_revenue_by_month() from public, anon, authenticated;
grant execute on function public.admin_revenue_by_month() to service_role;

-- ---- 3. Reported community posts ---------------------------------------------------
-- A signed-in person reports a post once. Staff work through open reports in
-- /admin/safeguarding (service role): keep the post, or remove it.
create table if not exists public.community_reports (
  post_id uuid not null references public.community_posts(id) on delete cascade,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  handled_at timestamptz,
  handled_by text, -- staff email
  primary key (post_id, reporter_id)
);
create index if not exists community_reports_open_idx on public.community_reports (created_at) where handled_at is null;

alter table public.community_reports enable row level security;

-- People see only their own reports (so the page can show "you reported this"),
-- and cannot change or withdraw one, or mark it handled.
drop policy if exists community_reports_select_own on public.community_reports;
create policy community_reports_select_own on public.community_reports
  for select to authenticated using (reporter_id = auth.uid());
drop policy if exists community_reports_insert_own on public.community_reports;
create policy community_reports_insert_own on public.community_reports
  for insert to authenticated with check (reporter_id = auth.uid() and handled_at is null and handled_by is null);

revoke all on public.community_reports from anon, authenticated;
grant select, insert on public.community_reports to authenticated;

-- ---- 4. Data requests (see, correct, erase, object) --------------------------------
-- A staff-only register: no policies, so only the service role reads or writes it.
create table if not exists public.data_requests (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('access', 'correction', 'erasure', 'objection', 'other')),
  requester_email text not null check (requester_email = lower(requester_email) and position('@' in requester_email) > 1),
  received_on date not null default current_date,
  due_on date not null,
  details text check (char_length(details) <= 2000),
  status text not null default 'open' check (status in ('open', 'done', 'refused')),
  outcome text check (char_length(outcome) <= 2000),
  created_by text not null,
  closed_by text,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  check ((status = 'open') = (closed_at is null))
);
create index if not exists data_requests_open_idx on public.data_requests (due_on) where status = 'open';

alter table public.data_requests enable row level security;
revoke all on public.data_requests from anon, authenticated;
