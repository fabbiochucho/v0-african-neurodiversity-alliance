-- 086: handing a learner over to another account. For example: a child's
-- record to the child once they are an adult, a record held for an adult to
-- that adult, or a record to another parent or holder.
--
-- Two people must agree: the owner offers it to an email address, and the
-- person signed in with that address accepts. Nothing moves until they accept,
-- and the offer lapses after 14 days.
--
-- Accepting moves, in one transaction, everything that says who the owner is:
--   * learner_profiles.user_id                    (who owns the learner)
--   * support_team_members.owner_id               (who the team belongs to)
--   * ieps.created_by, reports.generated_by,
--     screenings.screened_by                      (these columns decide access
--     and, for the first two, would block the old owner's account deletion;
--     the hand-over itself is written to both audit logs, so who did the work
--     before it is not lost)
--   * audit_log.owner_id                          (the history goes with the learner)
-- The old owner stays on the team with full access (ANDA 'parent' preset, and
-- the IMOYE role 'co_parent' if the learner is in IMOYE) until the new owner
-- removes them. IMOYE's private box, expenses, chats and check-ins pass to the
-- new owner: imoye_role() reads the owner live. (Owner decisions, 15 Dec 2026.)
--
-- The new owner's plan applies from then on: the learner counts against their
-- limit, and an account that is suspended or over its limit cannot accept.
--
-- Uploaded files: the 'learner-files' bucket was readable by whoever uploaded
-- a file (the first folder of its path). From now on a file that a learner's
-- record points to is readable and removable by that learner's current owner,
-- and by nobody else. Files are not moved or renamed.
--
-- Safe to run twice.

create table if not exists public.learner_handovers (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references public.learner_profiles(id) on delete cascade,
  from_user uuid not null references public.profiles(id) on delete cascade,
  to_email text not null check (to_email = lower(to_email) and to_email like '%_@_%'),
  -- True when the person receiving it is the person the record is about.
  to_is_learner boolean not null default false,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'cancelled')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '14 days',
  decided_at timestamptz
);
create unique index if not exists learner_handovers_one_pending
  on public.learner_handovers (learner_id) where status = 'pending';

alter table public.learner_handovers enable row level security;
revoke all on public.learner_handovers from anon, authenticated;
grant select on public.learner_handovers to authenticated;

-- The person who offered it and the person it is offered to can see it. Every
-- change goes through the functions below.
drop policy if exists learner_handovers_select on public.learner_handovers;
create policy learner_handovers_select on public.learner_handovers for select
  using (from_user = auth.uid() or to_email = lower(auth.jwt() ->> 'email'));

-- ---- Offer -------------------------------------------------------------------------
create or replace function public.learner_handover_offer(p_learner uuid, p_email text, p_is_learner boolean)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_email text := lower(trim(p_email));
  v_for text;
  v_id uuid;
begin
  if not exists (select 1 from public.learner_profiles l where l.id = p_learner and l.user_id = auth.uid()) then
    raise exception 'Only the person who holds this record can hand it over.';
  end if;
  if v_email = lower(auth.jwt() ->> 'email') then
    raise exception 'This record is already yours.';
  end if;
  select i.record_for into v_for from public.imoye_learners i where i.learner_id = p_learner;
  if v_for = 'self' and p_is_learner then
    raise exception 'This record already belongs to the person it is about.';
  end if;
  update public.learner_handovers set status = 'cancelled', decided_at = now()
  where learner_id = p_learner and status = 'pending';
  insert into public.learner_handovers (learner_id, from_user, to_email, to_is_learner)
  values (p_learner, auth.uid(), v_email, coalesce(p_is_learner, false))
  returning id into v_id;
  if v_for is not null then
    perform public.imoye_audit(p_learner, 'handover_offered', jsonb_build_object('email', v_email, 'to_the_learner', coalesce(p_is_learner, false)));
  end if;
  return v_id;
end;
$$;

-- ---- Cancel (the person who offered) or decline (the person offered) ----------------
create or replace function public.learner_handover_close(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  h public.learner_handovers;
  v_mine boolean;
begin
  select * into h from public.learner_handovers where id = p_id and status = 'pending' for update;
  v_mine := coalesce(h.from_user = auth.uid(), false);
  if h.id is null or not (v_mine or coalesce(h.to_email = lower(auth.jwt() ->> 'email'), false)) then
    raise exception 'No hand-over is waiting, or it is not yours.';
  end if;
  update public.learner_handovers set status = case when v_mine then 'cancelled' else 'declined' end, decided_at = now() where id = p_id;
  if exists (select 1 from public.imoye_learners i where i.learner_id = h.learner_id) then
    perform public.imoye_audit(h.learner_id, case when v_mine then 'handover_cancelled' else 'handover_declined' end, '{}'::jsonb);
  end if;
end;
$$;

-- ---- What is waiting for me. The person offered it cannot read the learner's
-- profile yet, so this hands out the name and who is offering, and nothing else.
create or replace function public.learner_handovers_for_me()
returns table (id uuid, learner_name text, from_name text, to_is_learner boolean, expires_at timestamptz)
language sql stable security definer set search_path = public as $$
  select h.id, l.name, nullif(trim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), ''), h.to_is_learner, h.expires_at
  from public.learner_handovers h
  join public.learner_profiles l on l.id = h.learner_id
  left join public.profiles p on p.id = h.from_user
  where h.status = 'pending' and h.expires_at > now()
    and h.to_email = lower(auth.jwt() ->> 'email') and l.user_id = h.from_user;
$$;

-- ---- Accept: the move ---------------------------------------------------------------
create or replace function public.learner_handover_accept(p_id uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  h public.learner_handovers;
  v_new uuid := auth.uid();
  v_email text := lower(auth.jwt() ->> 'email');
  v_old uuid;
  v_old_email text;
  v_name text;
  v_for text;
  v_in_imoye boolean;
begin
  if v_new is null or v_email is null then
    raise exception 'not signed in';
  end if;
  select * into h from public.learner_handovers
  where id = p_id and status = 'pending' and expires_at > now() and to_email = v_email
  for update;
  if h.id is null then
    raise exception 'No hand-over is waiting for this email address, or it has lapsed.';
  end if;
  select l.user_id, l.name into v_old, v_name from public.learner_profiles l where l.id = h.learner_id for update;
  if v_old is distinct from h.from_user or v_old = v_new then
    raise exception 'This record is no longer held by the person who offered it.';
  end if;
  if exists (select 1 from public.account_admin_status s where s.user_id = v_new and (s.suspended_at is not null or s.deleted_at is not null)) then
    raise exception 'This account cannot take a record at present.';
  end if;

  -- The learner counts against the new owner's plan (the cap in scripts/032 only watches inserts).
  perform pg_advisory_xact_lock(hashtext('learner_cap:' || v_new::text));
  if (select count(*) from public.learner_profiles where user_id = v_new)
     >= public.learner_limit(public.entitled_tier(v_new)) then
    raise exception 'learner_limit_reached: your plan allows % learner profile(s)',
      public.learner_limit(public.entitled_tier(v_new)) using errcode = 'P0001';
  end if;

  select i.record_for, true into v_for, v_in_imoye from public.imoye_learners i where i.learner_id = h.learner_id;
  v_in_imoye := coalesce(v_in_imoye, false);
  select lower(u.email) into v_old_email from auth.users u where u.id = v_old;

  update public.learner_profiles set user_id = v_new, updated_at = now() where id = h.learner_id;

  -- The team: the new owner's own seat goes, every other row follows the learner,
  -- and the old owner takes a seat with full access.
  delete from public.support_team_members
  where learner_id = h.learner_id and (member_user_id = v_new or invited_email = v_email);
  update public.support_team_members set owner_id = v_new where learner_id = h.learner_id;
  if v_old_email is not null then
    insert into public.support_team_members
      (learner_id, owner_id, learner_name, invited_email, role, member_user_id, status, accepted_at, permissions, imoye_role)
    values (h.learner_id, v_new, v_name, v_old_email, 'parent', v_old, 'active', now(),
      array['view', 'comment', 'add_observation', 'log_progress', 'suggest_goal', 'approve', 'manage_plan', 'invite', 'export', 'generate_report'],
      case when v_in_imoye then 'co_parent' end)
    on conflict (learner_id, invited_email) do nothing;
  end if;

  update public.ieps set created_by = v_new where learner_id = h.learner_id and created_by = v_old;
  update public.reports set generated_by = v_new where learner_id = h.learner_id and generated_by = v_old;
  update public.screenings set screened_by = v_new where learner_id = h.learner_id and screened_by = v_old;
  update public.audit_log set owner_id = v_new where learner_id = h.learner_id and owner_id = v_old;

  -- Who the record is for: handed to the person it is about, it becomes their
  -- own; handed on by that person, it becomes a record held with their agreement.
  if v_in_imoye then
    if h.to_is_learner then
      update public.imoye_learners set record_for = 'self', held_because = null where learner_id = h.learner_id;
    elsif v_for = 'self' then
      update public.imoye_learners set record_for = 'adult', held_because = 'person_agreed' where learner_id = h.learner_id;
    end if;
    perform public.imoye_audit(h.learner_id, 'handover_accepted', jsonb_build_object('from', v_old, 'to_the_learner', h.to_is_learner));
  end if;
  insert into public.audit_log (actor_id, owner_id, learner_id, action, resource)
  values (v_new, v_new, h.learner_id, 'change', 'learner handed over from another account');

  update public.learner_handovers set status = 'accepted', decided_at = now() where id = p_id;
  return h.learner_id;
end;
$$;

revoke all on function public.learner_handover_offer(uuid, text, boolean), public.learner_handover_close(uuid),
  public.learner_handovers_for_me(), public.learner_handover_accept(uuid) from public, anon, authenticated;
grant execute on function public.learner_handover_offer(uuid, text, boolean), public.learner_handover_close(uuid),
  public.learner_handovers_for_me(), public.learner_handover_accept(uuid) to authenticated;

-- ---- Uploaded files follow the learner ----------------------------------------------
-- The current owner of the learner whose record points to this file, or null
-- when no record does (a file still being uploaded).
create or replace function public.learner_file_owner(p_path text)
returns uuid language sql stable security definer set search_path = public as $$
  select l.user_id from public.learner_records r join public.learner_profiles l on l.id = r.learner_id
  where r.file_path = p_path limit 1;
$$;
revoke all on function public.learner_file_owner(text) from public, anon;
grant execute on function public.learner_file_owner(text) to authenticated;

drop policy if exists "learner_files_select_own" on storage.objects;
create policy "learner_files_select_own"
  on storage.objects for select to authenticated
  using (bucket_id = 'learner-files'
    and coalesce(public.learner_file_owner(name)::text, (storage.foldername(name))[1]) = auth.uid()::text);

drop policy if exists "learner_files_delete_own" on storage.objects;
create policy "learner_files_delete_own"
  on storage.objects for delete to authenticated
  using (bucket_id = 'learner-files'
    and coalesce(public.learner_file_owner(name)::text, (storage.foldername(name))[1]) = auth.uid()::text);
