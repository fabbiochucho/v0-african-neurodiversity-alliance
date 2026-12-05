-- 077: a receipt (photo or PDF) can be kept with an entry in a family's spending
-- record (scripts/076). Private to the parents on the learner's IMOYE team, like
-- the record itself: nobody else on the team can list, open, add or remove one.
-- Stored as <learner id>/<file id>.<ext> and opened through short-lived signed
-- links. Safe to run twice.

alter table public.imoye_expenses
  add column if not exists receipt_path text
  check (receipt_path is null or (length(receipt_path) <= 200 and public.imoye_path_learner(receipt_path) = learner_id));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('imoye-receipts', 'imoye-receipts', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

drop policy if exists imoye_receipts_read on storage.objects;
create policy imoye_receipts_read on storage.objects for select to authenticated
  using (bucket_id = 'imoye-receipts' and public.imoye_is_parent(public.imoye_path_learner(name)));

drop policy if exists imoye_receipts_add on storage.objects;
create policy imoye_receipts_add on storage.objects for insert to authenticated
  with check (bucket_id = 'imoye-receipts' and public.imoye_is_parent(public.imoye_path_learner(name)));

-- A parent who removes an entry removes its receipt with it.
drop policy if exists imoye_receipts_remove on storage.objects;
create policy imoye_receipts_remove on storage.objects for delete to authenticated
  using (bucket_id = 'imoye-receipts' and public.imoye_is_parent(public.imoye_path_learner(name)));
