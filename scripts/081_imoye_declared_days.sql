-- 081: days a government declares close to the day, for the IMOYE app. Run 070 first.
--
-- Eid is set by the sighting of the moon and announced by each country's
-- government a day or two ahead, so no public-holiday list has it reliably and
-- the app must not work the date out. ANDA staff enter the date here once it is
-- announced (/admin/declared-days), saying who announced it; the app then
-- greets every family in that country on that day.
--
-- The table holds no personal data: a country, a date, a name and the source.
-- Only ANDA staff write it, from the admin panel with the service role, after
-- its own staff check; nobody signed in to the app or the website can.
-- Anyone on an IMOYE team reads it. Safe to run twice.

create table if not exists public.imoye_declared_days (
  id uuid primary key default gen_random_uuid(),
  country text not null check (country ~ '^[A-Z]{2}$'), -- two-letter country code, as the app uses
  day date not null,
  name text not null check (length(trim(name)) between 1 and 80), -- e.g. "Eid al-Fitr"
  announced_by text not null check (length(trim(announced_by)) between 1 and 200), -- who declared it, e.g. "Federal Ministry of Interior"
  source_url text check (source_url is null or (length(source_url) <= 500 and source_url ~ '^https://')),
  entered_by text, -- the staff member's email
  created_at timestamptz not null default now()
);
create unique index if not exists imoye_declared_days_one on public.imoye_declared_days (country, day, lower(name));
create index if not exists imoye_declared_days_country on public.imoye_declared_days (country, day);

alter table public.imoye_declared_days enable row level security;
drop policy if exists imoye_declared_days_select on public.imoye_declared_days;
create policy imoye_declared_days_select on public.imoye_declared_days for select using (exists (select 1 from public.imoye_my_learners()));
revoke all on public.imoye_declared_days from public, anon, authenticated;
-- The app reads the country, the day and the name; who entered it stays with staff.
grant select (id, country, day, name) on public.imoye_declared_days to authenticated;
