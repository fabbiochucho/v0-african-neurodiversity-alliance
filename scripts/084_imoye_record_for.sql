-- 084: who an IMOYE record is for. Until now every record was a child's, run
-- by a parent. Now the owner says, when they turn IMOYE on, whether the record
-- is for their child, for themselves, or for an adult they support.
--
--   * 'child' : as before (every existing row).
--   * 'self'  : the owner is the learner. They agree for themselves.
--   * 'adult' : the owner holds the record for another adult, and must say why:
--               the person agreed, or the person's family agreed.
--
-- Access does not change: the owner is still imoye_role() = 'parent_admin' and
-- everyone else is invited. Both columns are set once, when the row is made.
-- No update is granted on them, so nobody, the owner included, can change who
-- a record is for afterwards. Team members can read them (the existing select
-- policy) so the app can word itself. Safe to run twice.

alter table public.imoye_learners
  add column if not exists record_for text not null default 'child',
  add column if not exists held_because text;

alter table public.imoye_learners drop constraint if exists imoye_learners_record_for_check;
alter table public.imoye_learners add constraint imoye_learners_record_for_check
  check (record_for in ('child', 'self', 'adult'));

-- A reason is given for an adult's record held by someone else, and only then.
alter table public.imoye_learners drop constraint if exists imoye_learners_held_because_check;
alter table public.imoye_learners add constraint imoye_learners_held_because_check
  check ((record_for = 'adult') = (held_because is not null)
         and (held_because is null or held_because in ('person_agreed', 'family_agreed')));
