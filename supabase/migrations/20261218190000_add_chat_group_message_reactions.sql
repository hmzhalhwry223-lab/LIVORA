create table if not exists public.chat_group_message_reactions (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.chat_group_messages(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  emoji text not null check (emoji in ('❤️','😂','😮','😢','👍','🔥')),
  created_at timestamptz not null default now(),
  unique (message_id, user_id, emoji)
);
create index if not exists chat_group_message_reactions_message_idx on public.chat_group_message_reactions(message_id, created_at);
alter table public.chat_group_message_reactions enable row level security;
drop policy if exists "Group members read message reactions" on public.chat_group_message_reactions;
create policy "Group members read message reactions" on public.chat_group_message_reactions for select to authenticated using (
 exists (select 1 from public.chat_group_messages msg join public.chat_group_members member on member.group_id=msg.group_id where msg.id=chat_group_message_reactions.message_id and member.user_id=(select auth.uid()))
);
drop policy if exists "Group members add own message reactions" on public.chat_group_message_reactions;
create policy "Group members add own message reactions" on public.chat_group_message_reactions for insert to authenticated with check (
 user_id=(select auth.uid()) and exists (select 1 from public.chat_group_messages msg join public.chat_group_members member on member.group_id=msg.group_id where msg.id=chat_group_message_reactions.message_id and member.user_id=(select auth.uid()))
);
drop policy if exists "Users remove own message reactions" on public.chat_group_message_reactions;
create policy "Users remove own message reactions" on public.chat_group_message_reactions for delete to authenticated using (
 user_id=(select auth.uid()) and exists (select 1 from public.chat_group_messages msg join public.chat_group_members member on member.group_id=msg.group_id where msg.id=chat_group_message_reactions.message_id and member.user_id=(select auth.uid()))
);
grant select,insert,delete on public.chat_group_message_reactions to authenticated;
do $$ begin alter publication supabase_realtime add table public.chat_group_message_reactions; exception when duplicate_object then null; end $$;