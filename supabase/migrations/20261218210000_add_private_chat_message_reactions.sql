create table if not exists public.chat_message_reactions (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  emoji text not null check (char_length(emoji) between 1 and 16),
  created_at timestamptz not null default now(),
  unique (message_id, user_id)
);
create index if not exists chat_message_reactions_message_idx on public.chat_message_reactions(message_id, created_at);
alter table public.chat_message_reactions enable row level security;
drop policy if exists "Conversation participants read message reactions" on public.chat_message_reactions;
create policy "Conversation participants read message reactions" on public.chat_message_reactions for select to authenticated using (
 exists (select 1 from public.messages msg join public.conversations c on c.id=msg.conversation_id where msg.id=chat_message_reactions.message_id and (c.participant_1=(select auth.uid()) or c.participant_2=(select auth.uid())))
);
drop policy if exists "Conversation participants add own message reactions" on public.chat_message_reactions;
create policy "Conversation participants add own message reactions" on public.chat_message_reactions for insert to authenticated with check (
 user_id=(select auth.uid()) and exists (select 1 from public.messages msg join public.conversations c on c.id=msg.conversation_id where msg.id=chat_message_reactions.message_id and (c.participant_1=(select auth.uid()) or c.participant_2=(select auth.uid())))
);
drop policy if exists "Users remove own message reactions" on public.chat_message_reactions;
create policy "Users remove own message reactions" on public.chat_message_reactions for delete to authenticated using (
 user_id=(select auth.uid()) and exists (select 1 from public.messages msg join public.conversations c on c.id=msg.conversation_id where msg.id=chat_message_reactions.message_id and (c.participant_1=(select auth.uid()) or c.participant_2=(select auth.uid())))
);
grant select,insert,delete on public.chat_message_reactions to authenticated;
do $$ begin alter publication supabase_realtime add table public.chat_message_reactions; exception when duplicate_object then null; end $$;