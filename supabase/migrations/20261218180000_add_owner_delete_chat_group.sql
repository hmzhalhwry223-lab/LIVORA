create or replace function public.delete_chat_group(p_group_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_role text;
begin
  if v_user_id is null then
    raise exception 'authentication_required';
  end if;

  select role into v_role
  from public.chat_group_members
  where group_id = p_group_id and user_id = v_user_id
  for update;

  if v_role is distinct from 'owner' then
    raise exception 'owner_only_action';
  end if;

  delete from public.chat_groups where id = p_group_id;

  if not found then
    raise exception 'group_not_found';
  end if;

  return jsonb_build_object('success', true);
end;
$$;

revoke all on function public.delete_chat_group(uuid) from public;
grant execute on function public.delete_chat_group(uuid) to authenticated;
