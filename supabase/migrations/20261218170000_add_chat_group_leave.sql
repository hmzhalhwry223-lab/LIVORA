create or replace function public.leave_chat_group(p_group_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_role text;
  v_next_owner uuid;
begin
  if v_user_id is null then
    raise exception 'authentication_required';
  end if;

  select role into v_role
  from public.chat_group_members
  where group_id = p_group_id and user_id = v_user_id
  for update;

  if v_role is null then
    raise exception 'not_a_group_member';
  end if;

  if v_role = 'owner' then
    select user_id into v_next_owner
    from public.chat_group_members
    where group_id = p_group_id and user_id <> v_user_id
    order by case role when 'admin' then 0 else 1 end, joined_at asc
    limit 1
    for update;

    if v_next_owner is null then
      raise exception 'owner_cannot_leave_without_successor';
    end if;

    update public.chat_group_members
    set role = 'owner'
    where group_id = p_group_id and user_id = v_next_owner;
  end if;

  delete from public.chat_group_members
  where group_id = p_group_id and user_id = v_user_id;

  return jsonb_build_object(
    'success', true,
    'ownership_transferred', v_role = 'owner',
    'new_owner_id', case when v_role = 'owner' then v_next_owner else null end
  );
end;
$$;

revoke all on function public.leave_chat_group(uuid) from public;
grant execute on function public.leave_chat_group(uuid) to authenticated;
