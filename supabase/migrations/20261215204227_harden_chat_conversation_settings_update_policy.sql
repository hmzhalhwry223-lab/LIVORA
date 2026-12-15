drop policy if exists "Users update own chat settings" on public.chat_conversation_settings;
create policy "Users update own chat settings"
on public.chat_conversation_settings for update to authenticated
using (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.conversations c
    where c.id = conversation_id
      and ((select auth.uid()) = c.participant_1 or (select auth.uid()) = c.participant_2)
  )
)
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.conversations c
    where c.id = conversation_id
      and ((select auth.uid()) = c.participant_1 or (select auth.uid()) = c.participant_2)
  )
);