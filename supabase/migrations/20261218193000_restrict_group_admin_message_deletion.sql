create or replace function public.delete_chat_group_message(p_message_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_group_id uuid;
  v_sender_id uuid;
  v_actor_id uuid := auth.uid();
  v_actor_role text;
  v_sender_role text;
begin
  if v_actor_id is null then
    raise exception 'Authentication required';
  end if;

  select m.group_id, m.sender_id
    into v_group_id, v_sender_id
  from public.chat_group_messages m
  where m.id = p_message_id;

  if v_group_id is null then
    raise exception 'Message not found';
  end if;

  v_actor_role := public.chat_group_member_role(v_group_id, v_actor_id);
  v_sender_role := public.chat_group_member_role(v_group_id, v_sender_id);

  if v_sender_id = v_actor_id or v_actor_role = 'owner' then
    delete from public.chat_group_messages where id = p_message_id;
    return;
  end if;

  if v_actor_role = 'admin' and v_sender_role = 'member' then
    delete from public.chat_group_messages where id = p_message_id;
    return;
  end if;

  raise exception 'Not allowed to delete this message';
end;
$function$;

revoke all on function public.delete_chat_group_message(uuid) from public;
grant execute on function public.delete_chat_group_message(uuid) to authenticated;
