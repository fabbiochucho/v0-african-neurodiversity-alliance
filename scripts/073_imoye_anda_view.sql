-- 073: let a learner's IMOYE team read a short summary of their ANDA record.
-- Two switches per learner, both off until the learner's owner (the parent who
-- holds the ANDA record) turns them on in the IMOYE app:
--   share_plan       the approved goals of the support plan and how each is going
--   share_screening  the NeuRafiki screening summaries already imported into ANDA
-- The team never gets the ANDA tables themselves: one function returns the
-- summary, and only what is switched on. Progress notes, drafts, files and the
-- rest of the record are never included. Each read by someone other than the
-- owner is written to the IMOYE audit trail. Safe to run twice.
--
-- The functions are named anda_for_imoye_* (not imoye_*) on purpose: running
-- scripts/070 again takes access away from every function called imoye_*.

alter table public.imoye_learners
  add column if not exists share_plan boolean not null default false,
  add column if not exists share_screening boolean not null default false;

create or replace function public.anda_for_imoye_share(p_learner uuid, p_plan boolean, p_screening boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if public.imoye_role(p_learner) is distinct from 'parent_admin' then
    raise exception 'Only the parent who holds the ANDA record can change this.';
  end if;
  update public.imoye_learners set share_plan = coalesce(p_plan, false), share_screening = coalesce(p_screening, false)
  where learner_id = p_learner;
  perform public.imoye_audit(p_learner, 'anda_sharing_changed',
    jsonb_build_object('plan', coalesce(p_plan, false), 'screening', coalesce(p_screening, false)));
end;
$$;

create or replace function public.anda_for_imoye_summary(p_learner uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_role text := public.imoye_role(p_learner);
  v_owner boolean;
  v_plan boolean;
  v_screening boolean;
begin
  if v_role is null then
    return null;
  end if;
  v_owner := v_role = 'parent_admin';
  select share_plan, share_screening into v_plan, v_screening from public.imoye_learners where learner_id = p_learner;
  if not v_owner and (v_plan or v_screening) then
    perform public.imoye_audit(p_learner, 'anda_record_viewed', jsonb_build_object('plan', v_plan, 'screening', v_screening));
  end if;
  return jsonb_build_object(
    'can_change', v_owner,
    'share_plan', v_plan,
    'share_screening', v_screening,
    'goals', case when v_owner or v_plan then (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', g.id, 'goal', g.goal_text, 'domain', g.domain, 'status', g.status, 'target_date', g.target_completion_date,
        'check_ins', (select count(*) from public.progress_logs p where p.goal_id = g.id),
        'last_check_in', (select max(p.logged_date) from public.progress_logs p where p.goal_id = g.id),
        'last_rating', (select p.rating from public.progress_logs p where p.goal_id = g.id order by p.logged_date desc, p.created_at desc limit 1)
      ) order by g.created_at), '[]'::jsonb)
      from public.iep_goals g join public.ieps i on i.id = g.iep_id
      where i.learner_id = p_learner and g.approval_status = 'approved'
    ) end,
    'screening', case when v_owner or v_screening then (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', r.id, 'date', r.record_date, 'summary', r.fields->>'summary'
      ) order by r.record_date desc nulls last, r.created_at desc), '[]'::jsonb)
      from public.learner_records r
      where r.learner_id = p_learner and r.record_type in ('neurafiki_assessment', 'neurafiki_check_in')
    ) end
  );
end;
$$;

revoke all on function public.anda_for_imoye_share(uuid, boolean, boolean), public.anda_for_imoye_summary(uuid) from public, anon, authenticated;
grant execute on function public.anda_for_imoye_share(uuid, boolean, boolean), public.anda_for_imoye_summary(uuid) to authenticated;
