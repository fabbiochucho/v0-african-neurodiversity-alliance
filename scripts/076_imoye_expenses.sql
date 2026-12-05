-- 076: what a family spends on a learner (school, therapy, books, medication,
-- transport, other), as a private record for the parents. A record only: no
-- payments. Parents on the learner's IMOYE team read, add and remove; nobody
-- else on the team, and no summary sent anywhere, ever includes it. A wrong
-- entry is removed and added again. Safe to run twice.

create table if not exists public.imoye_expenses (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references public.learner_profiles(id) on delete cascade,
  spent_on date not null,
  amount numeric(14, 2) not null check (amount > 0),
  currency text not null default 'NGN' check (currency ~ '^[A-Z]{3}$'),
  category text not null check (category in ('academics', 'therapy', 'books', 'medication', 'transport', 'other')),
  note text not null default '' check (length(note) <= 300),
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists imoye_expenses_learner on public.imoye_expenses (learner_id, spent_on desc);

alter table public.imoye_expenses enable row level security;

drop policy if exists imoye_expenses_parents on public.imoye_expenses;
create policy imoye_expenses_parents on public.imoye_expenses for all
  using (public.imoye_is_parent(learner_id))
  with check (public.imoye_is_parent(learner_id) and created_by = auth.uid());

revoke all on public.imoye_expenses from public, anon, authenticated;
grant select, insert, delete on public.imoye_expenses to authenticated;
