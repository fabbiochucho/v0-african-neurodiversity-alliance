-- 078: the IMOYE app shows public holidays for the learner's country. That
-- country is the one typed on the learner's ANDA profile, which IMOYE team
-- members cannot read. This function hands out that one field, and only to
-- people on the learner's IMOYE team. It is free text and may be empty; the app
-- falls back to its own guess then. Safe to run twice.

create or replace function public.imoye_learner_country(p_learner uuid)
returns text language sql stable security definer set search_path = public as $$
  select l.country from public.learner_profiles l
  where l.id = p_learner and public.imoye_role(p_learner) is not null;
$$;

revoke all on function public.imoye_learner_country(uuid) from public, anon, authenticated;
grant execute on function public.imoye_learner_country(uuid) to authenticated;
