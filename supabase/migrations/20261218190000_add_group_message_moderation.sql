alter table public.chat_group_messages
  add column if not exists pinned_at timestamptz,
  add column if not exists pinned_by uuid references public.profiles(id) on delete set null;

create index if not exists chat_group_messages_pinned_idx
  on public.chat_group_messages(group_id, pinned_at desc)
  where pinned_at is not null;

create or replace function public.set_chat_group_message_pin(p_message_id uuid, p_pinned boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare v_group_id uuid; v_role text;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select m.group_id into v_group_id from public.chat_group_messages m where m.id = p_message_id;
  if v_group_id is null then raise exception 'Message not found'; end if;
  v_role := public.chat_group_member_role(v_group_id, auth.uid());
  if v_role not in ('owner','admin') then raise exception 'Only group admins can pin messages'; end if;
  update public.chat_group_messages
  set pinned_at = case when p_pinned then now() else null end,
      pinned_by = case when p_pinned then auth.uid() else null end
  where id = p_message_id;
end;
$$;

create or replace function public.delete_chat_group_message(p_message_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_group_id uuid; v_sender_id uuid; v_role text;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select m.group_id, m.sender_id into v_group_id, v_sender_id
  from public.chat_group_messages m where m.id = p_message_id;
  if v_group_id is null then raise exception 'Message not found'; end if;
  v_role := public.chat_group_member_role(v_group_id, auth.uid());
  if v_sender_id <> auth.uid() and v_role not in ('owner','admin') then
    raise exception 'Not allowed to delete this message';
  end if;
  delete from public.chat_group_messages where id = p_message_id;
end;
$$;

revoke all on function public.set_chat_group_message_pin(uuid, boolean) from public;
revoke all on function public.delete_chat_group_message(uuid) from public;
grant execute on function public.set_chat_group_message_pin(uuid, boolean) to authenticated;
grant execute on function public.delete_chat_group_message(uuid) to authenticated;
