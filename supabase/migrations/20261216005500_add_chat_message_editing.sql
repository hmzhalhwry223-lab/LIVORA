-- Persist message edit timestamps and enforce sender-only content edits.
alter table public.messages
  add column if not exists edited_at timestamptz;


-- Give authenticated senders permission to update their own message rows.
-- The trigger below still prevents recipients from changing message content.
drop policy if exists "Senders edit their own messages" on public.messages;
create policy "Senders edit their own messages"
on public.messages for update to authenticated
using (
  sender_id = (select auth.uid())
  and exists (
    select 1 from public.conversations c
    where c.id = conversation_id
      and ((select auth.uid()) = c.participant_1 or (select auth.uid()) = c.participant_2)
  )
  and private.is_livora_account_active()
)
with check (
  sender_id = (select auth.uid())
  and exists (
    select 1 from public.conversations c
    where c.id = conversation_id
      and ((select auth.uid()) = c.participant_1 or (select auth.uid()) = c.participant_2)
  )
  and private.is_livora_account_active()
);

create or replace function public.guard_livora_chat_message_edits()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.sender_id is distinct from old.sender_id
     or new.conversation_id is distinct from old.conversation_id then
    raise exception 'Message ownership and conversation cannot be changed';
  end if;

  if new.content is distinct from old.content then
    if auth.uid() is null or auth.uid() <> old.sender_id then
      raise exception 'Only the message sender can edit this message';
    end if;
    new.edited_at := now();
  elsif new.edited_at is distinct from old.edited_at then
    raise exception 'Edited timestamp is managed by the database';
  end if;

  return new;
end;
$$;

drop trigger if exists guard_livora_chat_message_edits on public.messages;
create trigger guard_livora_chat_message_edits
before update on public.messages
for each row
execute function public.guard_livora_chat_message_edits();
