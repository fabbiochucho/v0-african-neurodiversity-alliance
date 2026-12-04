-- 072: phone notifications for the IMOYE app.
-- One row per phone a person has turned notifications on for. The value is the
-- address Expo's push service gave that phone; /api/imoye/notify sends to it.
-- A person sees, adds and removes only their own rows. Safe to run twice.

create table if not exists public.imoye_push_tokens (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  token text not null check (token ~ '^Expo(nent)?PushToken\[[A-Za-z0-9_-]{1,200}\]$'),
  created_at timestamptz not null default now(),
  primary key (user_id, token)
);

alter table public.imoye_push_tokens enable row level security;

drop policy if exists imoye_push_tokens_select_own on public.imoye_push_tokens;
create policy imoye_push_tokens_select_own on public.imoye_push_tokens for select using (user_id = auth.uid());
drop policy if exists imoye_push_tokens_insert_own on public.imoye_push_tokens;
create policy imoye_push_tokens_insert_own on public.imoye_push_tokens for insert with check (user_id = auth.uid());
drop policy if exists imoye_push_tokens_delete_own on public.imoye_push_tokens;
create policy imoye_push_tokens_delete_own on public.imoye_push_tokens for delete using (user_id = auth.uid());

revoke all on public.imoye_push_tokens from anon, authenticated;
grant select, insert, delete on public.imoye_push_tokens to authenticated;
