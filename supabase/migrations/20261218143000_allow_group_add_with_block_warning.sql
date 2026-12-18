-- Allow group invitations across block relationships, but disclose the blocked profile before confirmation.
create or replace function public.get_chat_group_block_conflicts(p_group_id uuid, p_user_id uuid)
returns table (
  id uuid,
  username text,
  display_name text,
  avatar_url text
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if not exists (
    select 1 from public.chat_group_members m
    where m.group_id = p_group_id and m.user_id = auth.uid()
      and m.role in ('owner','admin')
  ) then
    raise exception 'Only group admins can inspect invitation conflicts';
  end if;
  return query
  select distinct p.id, p.username, p.display_name, p.avatar_url
  from public.user_blocks b
  join public.chat_group_members gm
    on gm.group_id = p_group_id
   and gm.user_id in (b.blocker_id, b.blocked_user_id)
  join public.profiles p on p.id = b.blocked_user_id
  where (b.blocker_id = p_user_id or b.blocked_user_id = p_user_id)
    and (b.blocker_id = gm.user_id or b.blocked_user_id = gm.user_id)
  order by p.display_name nulls last, p.username nulls last;
end;
$$;

revoke all on function public.get_chat_group_block_conflicts(uuid, uuid) from public;
grant execute on function public.get_chat_group_block_conflicts(uuid, uuid) to authenticated;

create or replace function public.add_chat_group_members(p_group_id uuid, p_user_ids uuid[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_added integer;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if not exists (
    select 1 from public.chat_group_members m
    where m.group_id = p_group_id and m.user_id = auth.uid()
      and m.role in ('owner','admin')
  ) then
    raise exception 'Only group admins can add members';
  end if;
  if p_user_ids is null or cardinality(p_user_ids) = 0 then
    return 0;
  end if;
  if cardinality(p_user_ids) > 100 then
    raise exception 'A maximum of 100 users can be added at once';
  end if;
  insert into public.chat_group_members(group_id, user_id, role, added_by)
  select p_group_id, p.id, 'member', auth.uid()
  from public.profiles p
  where p.id = any(p_user_ids)
    and p.id <> auth.uid()
  on conflict (group_id, user_id) do nothing;
  get diagnostics v_added = row_count;
  return v_added;
end;
$$;

revoke all on function public.add_chat_group_members(uuid, uuid[]) from public;
grant execute on function public.add_chat_group_members(uuid, uuid[]) to authenticated;
