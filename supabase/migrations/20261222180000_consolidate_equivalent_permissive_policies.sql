-- Consolidate equivalent permissive policies without changing their combined OR semantics.
-- Restrictive account-deletion policies are intentionally left untouched.

drop policy if exists "Recipients mark messages as read" on public.messages;
drop policy if exists "Senders edit their own messages" on public.messages;
create policy "Participants update messages as recipients or senders"
on public.messages for update to authenticated
using (
  (
    sender_id <> (select auth.uid())
    and exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and ((select auth.uid()) = c.participant_1 or (select auth.uid()) = c.participant_2)
    )
  )
  or
  (
    sender_id = (select auth.uid())
    and exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and ((select auth.uid()) = c.participant_1 or (select auth.uid()) = c.participant_2)
    )
    and private.is_livora_account_active()
  )
)
with check (
  (
    sender_id <> (select auth.uid())
    and exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and ((select auth.uid()) = c.participant_1 or (select auth.uid()) = c.participant_2)
    )
  )
  or
  (
    sender_id = (select auth.uid())
    and exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and ((select auth.uid()) = c.participant_1 or (select auth.uid()) = c.participant_2)
    )
    and private.is_livora_account_active()
  )
);

drop policy if exists "Accepted collaborators can view invited posts" on public.posts;
drop policy if exists "Posts visible to public or accepted followers" on public.posts;
create policy "Posts visible to public, followers, and accepted collaborators"
on public.posts for select to anon, authenticated
using (
  private.can_view_user_content(user_id)
  or (
    (select auth.uid()) is not null
    and exists (
      select 1 from public.post_collaborators pc
      where pc.post_id = posts.id
        and pc.collaborator_id = (select auth.uid())
        and pc.status = 'accepted'
    )
  )
);

drop policy if exists "Story owners can view story viewers" on public.story_views;
drop policy if exists "Users can read their own story views" on public.story_views;
create policy "Users and story owners can read story views"
on public.story_views for select to authenticated
using (
  viewer_id = (select auth.uid())
  or exists (
    select 1 from public.stories s
    where s.id = story_views.story_id and s.user_id = (select auth.uid())
  )
);

drop policy if exists "Admins can read all reports" on public.user_reports;
drop policy if exists "Users read their own reports" on public.user_reports;
create policy "Admins and reporters can read reports"
on public.user_reports for select to authenticated
using (
  reporter_id = (select auth.uid())
  or exists (
    select 1 from public.app_admins a
    where a.user_id = (select auth.uid())
  )
);

notify pgrst, 'reload schema';
