-- The language someone uses the site in, so the emails the scheduled jobs send
-- (welcome, check-in reminder, weekly digest) can be written in it. Null means
-- English. No new table; profiles and digest_subscribers keep their policies.

alter table public.profiles add column if not exists language text;
alter table public.profiles drop constraint if exists profiles_language_check;
alter table public.profiles add constraint profiles_language_check check (language is null or language ~ '^[a-z]{2,3}$');

alter table public.digest_subscribers add column if not exists language text;
alter table public.digest_subscribers drop constraint if exists digest_subscribers_language_check;
alter table public.digest_subscribers add constraint digest_subscribers_language_check check (language is null or language ~ '^[a-z]{2,3}$');

-- Same two functions as scripts/051, now also returning the language.
drop function if exists public.lifecycle_welcome_due();
drop function if exists public.lifecycle_reminder_due();

create function public.lifecycle_welcome_due()
returns table (user_id uuid, email text, first_name text, language text)
language sql stable security definer set search_path = public as $$
  select p.id, u.email::text, p.first_name, p.language
  from auth.users u
  join public.profiles p on p.id = u.id
  left join public.email_lifecycle l on l.user_id = p.id
  where u.email_confirmed_at is not null
    and u.created_at > now() - interval '7 days'
    and l.welcome_sent_at is null
  limit 500;
$$;

create function public.lifecycle_reminder_due()
returns table (user_id uuid, email text, first_name text, language text)
language sql stable security definer set search_path = public as $$
  select p.id, u.email::text, p.first_name, p.language
  from auth.users u
  join public.profiles p on p.id = u.id
  left join public.email_lifecycle l on l.user_id = p.id
  where u.email_confirmed_at is not null
    and u.created_at < now() - interval '7 days'
    and exists (select 1 from public.learner_profiles lp where lp.user_id = p.id)
    and not exists (
      select 1 from public.progress_logs pl
      where pl.logged_by = p.id and pl.created_at > now() - interval '7 days'
    )
    and l.reminders_off_at is null
    and (l.last_reminder_at is null or l.last_reminder_at < now() - interval '7 days')
  limit 500;
$$;

revoke execute on function public.lifecycle_welcome_due(), public.lifecycle_reminder_due() from public, anon, authenticated;
grant execute on function public.lifecycle_welcome_due(), public.lifecycle_reminder_due() to service_role;
