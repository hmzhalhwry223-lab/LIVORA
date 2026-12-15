-- Persist message edit timestamps and enforce sender-only content edits.
alter table public.messages
  add column if not exists edited_at timestamptz;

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
