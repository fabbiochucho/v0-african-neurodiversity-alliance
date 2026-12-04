-- A super admin can give an account a plan without a payment (family, pilot
-- users, partners), and end it at any time. Safe to run more than once.
--
-- A grant counts exactly like a paid plan: entitled_tier() returns the higher of
-- the paid tier and any current grant, so every gate that already uses it
-- (tier_allows, has_permission, the learner cap, the app) follows without change.
-- A grant never creates a payment or a subscriptions row, and never renews.

create table if not exists public.plan_grants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  tier text not null check (tier in ('premium', 'pro', 'institutional')),
  reason text not null check (char_length(trim(reason)) between 3 and 500),
  granted_by text not null,           -- staff email
  created_at timestamp with time zone not null default now(),
  expires_at timestamp with time zone, -- null: until a super admin ends it
  ended_at timestamp with time zone,
  ended_by text
);

create index if not exists idx_plan_grants_user on public.plan_grants(user_id) where ended_at is null;

alter table public.plan_grants enable row level security;

-- The account holder can see their own grants. Nobody writes through the API:
-- grants are made and ended by the staff panel with the service role.
drop policy if exists "plan_grants_select_own" on public.plan_grants;
create policy "plan_grants_select_own"
  on public.plan_grants for select
  using (user_id = auth.uid());

revoke all on public.plan_grants from anon, authenticated;
grant select on public.plan_grants to authenticated;

-- Same paid-plan rule as scripts/032 (active, unexpired, backed by a successful
-- payment), plus current grants.
create or replace function public.entitled_tier(p_user uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (
      select x.tier from (
        select s.tier
        from public.subscriptions s
        where s.user_id = p_user
          and s.status = 'active'
          and s.tier in ('premium', 'pro', 'institutional')
          and s.renewal_date > now()
          and exists (
            select 1 from public.payment_transactions t
            where t.subscription_id = s.id and t.status = 'successful'
          )
        union all
        select g.tier
        from public.plan_grants g
        where g.user_id = p_user
          and g.ended_at is null
          and (g.expires_at is null or g.expires_at > now())
      ) x
      order by public.tier_rank(x.tier) desc
      limit 1
    ),
    'free'
  );
$$;

revoke all on function public.entitled_tier(uuid) from public, anon;
grant execute on function public.entitled_tier(uuid) to authenticated, service_role;
