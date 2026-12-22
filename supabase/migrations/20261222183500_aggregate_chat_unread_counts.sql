-- Reduce chat-list payloads by returning unread message totals per conversation.
-- This function runs as the caller and relies on the existing RLS policies on
-- messages and conversations; it accepts no user-supplied identity.

create index if not exists messages_unread_conversation_sender_idx
  on public.messages (conversation_id, sender_id)
  where read_at is null;

create or replace function public.get_my_chat_unread_counts()
returns table (conversation_id uuid, unread_count bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select m.conversation_id, count(*)::bigint as unread_count
  from public.messages as m
  where m.read_at is null
    and m.sender_id <> (select auth.uid())
    and exists (
      select 1
      from public.conversations as c
      where c.id = m.conversation_id
        and (
          c.participant_1 = (select auth.uid())
          or c.participant_2 = (select auth.uid())
        )
    )
  group by m.conversation_id;
$$;

revoke all on function public.get_my_chat_unread_counts() from PUBLIC, anon;
grant execute on function public.get_my_chat_unread_counts() to authenticated;
