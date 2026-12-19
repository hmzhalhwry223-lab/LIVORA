-- Add active-account enforcement to authenticated SECURITY DEFINER RPCs.
-- RELEASE BRANCH REVIEW DRAFT. Requires:
--   1) 20261219200000_add_livora_multi_account_ownership.sql
--   2) 20261219201000_enforce_active_livora_account_sessions.sql
-- This migration preserves the reviewed production business logic, SECURITY DEFINER
-- setting, search_path, signatures, and existing ACLs for the RPCs below.
-- It intentionally does not alter chat_group_member_role or trigger-only functions.
-- Verify every deployed function definition against production before applying.

begin;

create or replace function public.add_chat_group_members(p_group_id uuid, p_user_ids uuid[])
returns integer
language plpgsql
security definer
set search_path = ''
as $function$
declare v_added integer;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if not private.is_livora_account_active() then raise exception 'LIVORA account is inactive'; end if;
  if not exists (
    select 1 from public.chat_group_members m
    where m.group_id = p_group_id and m.user_id = auth.uid() and m.role in ('owner','admin')
  ) then raise exception 'Only group admins can add members'; end if;
  if p_user_ids is null or cardinality(p_user_ids) = 0 then return 0; end if;
  if cardinality(p_user_ids) > 100 then raise exception 'A maximum of 100 users can be added at once'; end if;
  insert into public.chat_group_members(group_id, user_id, role, added_by)
  select p_group_id, p.id, 'member', auth.uid()
  from public.profiles p
  where p.id = any(p_user_ids) and p.id <> auth.uid()
  on conflict (group_id, user_id) do nothing;
  get diagnostics v_added = row_count;
  return v_added;
end;
$function$;

create or replace function public.create_chat_group(p_name text, p_description text default ''::text)
returns setof public.chat_groups
language plpgsql
security definer
set search_path = ''
as $function$
declare v_user uuid := auth.uid();
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  if not private.is_livora_account_active() then raise exception 'LIVORA account is inactive'; end if;
  if p_name is null or char_length(btrim(p_name)) not between 1 and 80 then
    raise exception 'Group name must be between 1 and 80 characters';
  end if;
  return query
    insert into public.chat_groups(name, description, created_by)
    values (btrim(p_name), coalesce(p_description, ''), v_user)
    returning *;
end;
$function$;

create or replace function public.delete_chat_conversation_for_everyone(p_conversation_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
begin
  if auth.uid() is null or not exists (
    select 1 from public.conversations c where c.id = p_conversation_id
    and (auth.uid() = c.participant_1 or auth.uid() = c.participant_2)
  ) then
    raise exception 'Not authorized to delete this conversation';
  end if;
  if not private.is_livora_account_active() then raise exception 'LIVORA account is inactive'; end if;
  delete from public.conversations where id = p_conversation_id;
end;
$function$;

create or replace function public.delete_chat_group(p_group_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $function$
declare
  v_user_id uuid := auth.uid();
  v_role text;
begin
  if v_user_id is null then
    raise exception 'authentication_required';
  end if;
  if not private.is_livora_account_active() then raise exception 'LIVORA account is inactive'; end if;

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
$function$;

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
  if not private.is_livora_account_active() then raise exception 'LIVORA account is inactive'; end if;

  select m.group_id, m.sender_id
    into v_group_id, v_sender_id
  from public.chat_group_messages m
  where m.id = p_message_id;

  if v_group_id is null then
    raise exception 'Message not found';
  end if;

  v_actor_role := public.chat_group_member_role(v_group_id, v_actor_id);
  v_sender_role := public.chat_group_member_role(v_group_id, v_sender_id);

  if v_sender_id = v_actor_id then
    delete from public.chat_group_messages where id = p_message_id;
    return;
  end if;

  if v_actor_role = 'owner' then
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

create or replace function public.get_chat_group_block_conflicts(p_group_id uuid, p_user_id uuid)
returns table(id uuid, username text, display_name text, avatar_url text)
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if not private.is_livora_account_active() then raise exception 'LIVORA account is inactive'; end if;
  if not exists (
    select 1 from public.chat_group_members m
    where m.group_id = p_group_id and m.user_id = auth.uid() and m.role in ('owner','admin')
  ) then raise exception 'Only group admins can inspect invitation conflicts'; end if;
  return query
  select distinct p.id, p.username, p.display_name, p.avatar_url
  from public.user_blocks b
  join public.chat_group_members gm
    on gm.group_id = p_group_id and gm.user_id in (b.blocker_id, b.blocked_user_id)
  join public.profiles p on p.id = b.blocked_user_id
  where (b.blocker_id = p_user_id or b.blocked_user_id = p_user_id)
    and (b.blocker_id = gm.user_id or b.blocked_user_id = gm.user_id)
  order by p.display_name nulls last, p.username nulls last;
end;
$function$;

create or replace function public.has_reacted_to_story(p_story_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $function$
  select private.is_livora_account_active() and exists (
    select 1
    from public.story_reactions r
    join public.stories s on s.id = r.story_id
    where r.story_id = p_story_id
      and r.actor_id = auth.uid()
      and s.expires_at > now()
  );
$function$;

create or replace function public.leave_chat_group(p_group_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $function$
declare
  v_user_id uuid := auth.uid();
  v_role text;
  v_next_owner uuid;
begin
  if v_user_id is null then
    raise exception 'authentication_required';
  end if;
  if not private.is_livora_account_active() then raise exception 'LIVORA account is inactive'; end if;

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
$function$;

create or replace function public.manage_chat_group_member(p_group_id uuid, p_target_user_id uuid, p_action text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor_role text;
  v_target_role text;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if not private.is_livora_account_active() then raise exception 'LIVORA account is inactive'; end if;
  v_actor_role := public.chat_group_member_role(p_group_id, auth.uid());
  if v_actor_role not in ('owner','admin') then raise exception 'Only group admins can manage members'; end if;
  v_target_role := public.chat_group_member_role(p_group_id, p_target_user_id);
  if v_target_role is null then return false; end if;
  if p_action = 'remove' then
    if p_target_user_id = auth.uid() then raise exception 'Use leave group to remove yourself'; end if;
    if v_target_role = 'owner' then raise exception 'The group owner cannot be removed'; end if;
    if v_actor_role <> 'owner' and v_target_role = 'admin' then raise exception 'Only the owner can remove admins'; end if;
    delete from public.chat_group_members where group_id = p_group_id and user_id = p_target_user_id;
    return true;
  elsif p_action in ('promote','demote') then
    if v_actor_role <> 'owner' then raise exception 'Only the owner can change admin roles'; end if;
    if p_target_user_id = auth.uid() or v_target_role = 'owner' then raise exception 'Invalid role target'; end if;
    update public.chat_group_members
      set role = case when p_action = 'promote' then 'admin' else 'member' end
      where group_id = p_group_id and user_id = p_target_user_id;
    return true;
  else
    raise exception 'Unsupported member action';
  end if;
end;
$function$;

create or replace function public.notify_story_reaction(p_story_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  v_actor uuid := auth.uid();
  v_owner uuid;
  v_inserted uuid;
begin
  if v_actor is null then
    raise exception 'Authentication required';
  end if;
  if not private.is_livora_account_active() then raise exception 'LIVORA account is inactive'; end if;

  select user_id into v_owner
  from public.stories
  where id = p_story_id
    and expires_at > now();

  if v_owner is null then
    raise exception 'Story not found or expired';
  end if;

  if v_owner = v_actor then
    return;
  end if;

  insert into public.story_reactions (story_id, actor_id)
  values (p_story_id, v_actor)
  on conflict (story_id, actor_id) do nothing
  returning id into v_inserted;

  if v_inserted is not null then
    insert into public.notifications (user_id, actor_id, type, message)
    values (v_owner, v_actor, 'story_reaction', p_story_id::text);
  end if;
end;
$function$;

create or replace function public.record_story_view(p_story_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_viewer_id uuid := auth.uid();
  v_inserted integer := 0;
begin
  if v_viewer_id is null then
    raise exception 'Authentication required';
  end if;
  if not private.is_livora_account_active() then raise exception 'LIVORA account is inactive'; end if;

  insert into public.story_views (story_id, viewer_id)
  select s.id, v_viewer_id
  from public.stories s
  where s.id = p_story_id
    and s.user_id <> v_viewer_id
    and s.expires_at > now()
  on conflict (story_id, viewer_id) do nothing;

  get diagnostics v_inserted = row_count;
  return v_inserted > 0;
end;
$function$;

create or replace function public.set_chat_group_message_pin(p_message_id uuid, p_pinned boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_group_id uuid;
  v_role text;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if not private.is_livora_account_active() then raise exception 'LIVORA account is inactive'; end if;
  select m.group_id into v_group_id
  from public.chat_group_messages m where m.id = p_message_id;
  if v_group_id is null then raise exception 'Message not found'; end if;
  v_role := public.chat_group_member_role(v_group_id, auth.uid());
  if v_role not in ('owner','admin') then raise exception 'Only group admins can pin messages'; end if;
  update public.chat_group_messages
  set pinned_at = case when p_pinned then now() else null end,
      pinned_by = case when p_pinned then auth.uid() else null end
  where id = p_message_id;
end;
$function$;

create or replace function public.update_chat_group_details(p_group_id uuid, p_name text, p_avatar_url text default null::text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if not private.is_livora_account_active() then raise exception 'LIVORA account is inactive'; end if;
  if public.chat_group_member_role(p_group_id, auth.uid()) not in ('owner','admin') then
    raise exception 'Only group admins can edit group details';
  end if;
  if p_name is null or char_length(btrim(p_name)) not between 1 and 80 then
    raise exception 'Group name must be between 1 and 80 characters';
  end if;
  update public.chat_groups
    set name = btrim(p_name),
        avatar_url = case when p_avatar_url is null then avatar_url else nullif(btrim(p_avatar_url), '') end,
        updated_at = now()
    where id = p_group_id;
  return found;
end;
$function$;

commit;
