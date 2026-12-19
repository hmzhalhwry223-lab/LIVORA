-- In-app notifications for new group messages only. Private-message notification behavior is unchanged.
alter table public.notifications
  add column if not exists group_id uuid references public.chat_groups(id) on delete cascade;

alter table public.notifications
  drop constraint if exists notifications_type_check;

alter table public.notifications
  add constraint notifications_type_check
  check (type = any (array['like','comment','comment_like','follow','system','message','story_reaction','group_message']));

create index if not exists notifications_group_message_unread_idx
  on public.notifications(user_id, created_at desc)
  where type = 'group_message' and is_read = false;

create or replace function public.notify_chat_group_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_group_name text;
begin
  select g.name into v_group_name
  from public.chat_groups g
  where g.id = new.group_id;

  insert into public.notifications(user_id, actor_id, type, message, group_id)
  select m.user_id,
         new.sender_id,
         'group_message',
         left(coalesce(v_group_name, 'Group') || ': ' || new.content, 500),
         new.group_id
  from public.chat_group_members m
  where m.group_id = new.group_id
    and m.user_id <> new.sender_id;

  return new;
end;
$$;

drop trigger if exists chat_group_message_notification_after_insert on public.chat_group_messages;
create trigger chat_group_message_notification_after_insert
after insert on public.chat_group_messages
for each row execute function public.notify_chat_group_message();

revoke all on function public.notify_chat_group_message() from public, anon, authenticated;
