-- 085: a seat for the learner. In an adult's record that someone else holds
-- (record_for = 'adult', scripts/084) the holder can invite the adult the
-- record is about. That person gets the IMOYE role 'learner'.
--
-- What the role opens follows from the policies in scripts/070, which name the
-- roles that may write: 'learner' is in none of those lists, so the learner
--   * reads their own record: reports, targets, updates, check-ins, the team
--     list (names, not email addresses);
--   * can chat with the team (chats are open to everyone on the team);
--   * writes nothing else, and never sees the holders' private box (fee and
--     notes), expenses or the audit trail.
-- The record holders still read every chat, as the app tells everyone.
--
-- One seat per record, and only in an adult's held record: a child's record
-- has none, and in a person's own record the owner is the learner.
-- Safe to run twice.

alter table public.support_team_members drop constraint if exists support_team_members_imoye_role_check;
alter table public.support_team_members add constraint support_team_members_imoye_role_check
  check (imoye_role in ('co_parent', 'class_teacher', 'support_teacher', 'caregiver', 'learner'));

create unique index if not exists support_team_members_one_imoye_learner
  on public.support_team_members (learner_id) where imoye_role = 'learner';

-- As in scripts/070, plus the learner's seat. ANDA's own team roles have no
-- word for "the person themselves", so the row is filed as other_professional
-- there; it carries no ANDA permissions and opens nothing in ANDA.
create or replace function public.imoye_invite(p_learner uuid, p_email text, p_role text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_email text := lower(trim(p_email));
  v_id uuid;
begin
  if public.imoye_role(p_learner) is distinct from 'parent_admin' then
    raise exception 'Only the parent administrator can invite people.';
  end if;
  if p_role is null or p_role not in ('co_parent', 'class_teacher', 'support_teacher', 'caregiver', 'learner') then
    raise exception 'Unknown role.';
  end if;
  if v_email = lower(auth.jwt() ->> 'email') then
    raise exception 'You cannot invite yourself.';
  end if;
  if p_role = 'learner' then
    if (select i.record_for from public.imoye_learners i where i.learner_id = p_learner) is distinct from 'adult' then
      raise exception 'Only a record held for an adult has a seat for the learner.';
    end if;
    if exists (select 1 from public.support_team_members m
               where m.learner_id = p_learner and m.imoye_role = 'learner' and m.invited_email <> v_email) then
      raise exception 'This record already has a seat for the learner. Remove that person first.';
    end if;
  end if;
  insert into public.support_team_members (learner_id, owner_id, learner_name, invited_email, role, imoye_role, invite_expires_at)
  select p_learner, auth.uid(), l.name, v_email,
         case p_role when 'co_parent' then 'parent' when 'caregiver' then 'caregiver' when 'learner' then 'other_professional' else 'teacher' end,
         p_role, now() + interval '14 days'
  from public.learner_profiles l where l.id = p_learner
  on conflict (learner_id, invited_email) do update
    set imoye_role = excluded.imoye_role,
        invite_expires_at = case when support_team_members.status = 'pending' then excluded.invite_expires_at
                                 else support_team_members.invite_expires_at end
  returning id into v_id;
  return v_id;
end;
$$;
