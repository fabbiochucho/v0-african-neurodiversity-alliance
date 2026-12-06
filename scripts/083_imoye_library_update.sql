-- 083: IMOYE: bring a learner's copy of a library curriculum up to date. Run 079 and 080 first.
--
-- A parent's copy of a library curriculum (080) was fixed at the moment it was
-- made. When staff correct the library version (remove it and publish it again
-- under the same name), a parent can now pull the corrections into the copy:
--
--   * a topic with the same subject and title gets the library's term, week,
--     code and details; it stays the same row, so "covered" marks and the
--     daily-report activities that name it are kept;
--   * a topic the copy does not have is added;
--   * a topic the library no longer has is left where it is. Nothing a teacher
--     has marked or reported against is ever taken away by an update.
--
-- Only a parent, only for a copy that came from the library. Audited.
-- Safe to run twice.

create or replace function public.anda_for_imoye_update_from_library(p_learner uuid, p_curriculum uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_name text; v_lib uuid; v_changed integer; v_added integer;
begin
  if not public.imoye_is_parent(p_learner) then
    raise exception 'Only a parent on this learner''s team can update a curriculum from the library.';
  end if;
  select name into v_name from public.imoye_curricula
   where id = p_curriculum and learner_id = p_learner and source like 'ANDA library:%';
  if v_name is null then
    raise exception 'That curriculum did not come from the library.';
  end if;
  select id into v_lib from public.imoye_library_curricula where lower(name) = lower(v_name);
  if v_lib is null then
    raise exception 'The library no longer has a curriculum called "%".', v_name;
  end if;

  -- The library's lines, one per subject and title (the first wins if a file names a topic twice).
  create temporary table anda_for_imoye_lib on commit drop as
    select distinct on (lower(subject), lower(title)) subject, title, term, week, code, body, sort_order
      from public.imoye_library_items where library_id = v_lib
     order by lower(subject), lower(title), sort_order, id;

  update public.imoye_curriculum_items i
     set term = l.term, week = l.week, code = l.code, body = l.body
    from anda_for_imoye_lib l
   where i.curriculum_id = p_curriculum and lower(i.subject) = lower(l.subject) and lower(i.title) = lower(l.title)
     and (i.term, i.week, i.code, i.body) is distinct from (l.term, l.week, l.code, l.body);
  get diagnostics v_changed = row_count;

  insert into public.imoye_curriculum_items (curriculum_id, learner_id, subject, term, week, code, title, body, sort_order)
  select p_curriculum, p_learner, l.subject, l.term, l.week, l.code, l.title, l.body, l.sort_order
    from anda_for_imoye_lib l
   where not exists (select 1 from public.imoye_curriculum_items i
                      where i.curriculum_id = p_curriculum and lower(i.subject) = lower(l.subject) and lower(i.title) = lower(l.title));
  get diagnostics v_added = row_count;
  drop table anda_for_imoye_lib;

  if v_changed + v_added > 0 then
    perform public.imoye_audit(p_learner, 'curriculum_updated', jsonb_build_object('name', v_name, 'items_changed', v_changed, 'items_added', v_added));
  end if;
  return jsonb_build_object('items_changed', v_changed, 'items_added', v_added);
end;
$$;

revoke all on function public.anda_for_imoye_update_from_library(uuid, uuid) from public, anon, authenticated;
grant execute on function public.anda_for_imoye_update_from_library(uuid, uuid) to authenticated;
