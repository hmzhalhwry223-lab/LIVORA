-- Harden direct access to chat_group_member_role while preserving admin use.
-- The helper remains usable by group owners/admins to inspect a target member's
-- role, and by a member to inspect their own role. SECURITY DEFINER callers
-- continue to work because their effective database role is the function owner.

begin;

create or replace function public.chat_group_member_role(
  p_group_id uuid,
  p_user_id uuid default auth.uid()
)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_actor_id uuid := auth.uid();
  v_role text;
begin
  if v_actor_id is null or p_user_id is null then
    return null;
  end if;

  if not private.is_livora_account_active() then
    raise exception 'LIVORA account is inactive';
  end if;

  if p_user_id <> v_actor_id and not exists (
    select 1
    from public.chat_group_members actor_membership
    where actor_membership.group_id = p_group_id
      and actor_membership.user_id = v_actor_id
      and actor_membership.role in ('owner', 'admin')
  ) then
    raise exception 'Only group admins can inspect another member role';
  end if;

  select target_membership.role
    into v_role
    from public.chat_group_members target_membership
   where target_membership.group_id = p_group_id
     and target_membership.user_id = p_user_id
   limit 1;

  return v_role;
end;
$function$;

commit;
