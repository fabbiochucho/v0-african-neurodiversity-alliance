-- Records which scripts/*.sql files have been applied to this database, so
-- nobody has to remember. Written by scripts/apply.sh. Service role only.
create table if not exists public.schema_migrations (
  filename text primary key,
  applied_at timestamp with time zone not null default now()
);
alter table public.schema_migrations enable row level security;
revoke all on public.schema_migrations from anon, authenticated;
