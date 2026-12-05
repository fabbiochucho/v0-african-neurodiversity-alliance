-- 074: the monthly support fee can be in a currency other than naira.
-- The amount stays in monthly_fee_ngn (the name is historical: it is a whole
-- number of whichever currency fee_currency names). Existing rows are naira.
-- Access does not change: the column is in imoye_parent_private, which only
-- parents can read. Safe to run twice.

alter table public.imoye_parent_private
  add column if not exists fee_currency text not null default 'NGN'
  check (fee_currency ~ '^[A-Z]{3}$');
