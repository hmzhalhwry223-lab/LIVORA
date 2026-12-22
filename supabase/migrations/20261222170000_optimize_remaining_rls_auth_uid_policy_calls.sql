-- Performance-only RLS optimization: evaluate auth.uid() once per statement
-- instead of once per candidate row. Policy predicates and access rules remain unchanged.

drop policy if exists "Members read group membership" on public.chat_group_members;
create policy "Members read group membership"
on public.chat_group_members for select to authenticated
using (public.chat_group_member_role(group_id, (select auth.uid())) is not null);

drop policy if exists "Authors and group admins delete group messages" on public.chat_group_messages;
create policy "Authors and group admins delete group messages"
on public.chat_group_messages for delete to authenticated
using (
  sender_id = (select auth.uid())
  or public.chat_group_member_role(group_id, (select auth.uid())) in ('owner','admin')
);

drop policy if exists "Authors edit their group messages" on public.chat_group_messages;
create policy "Authors edit their group messages"
on public.chat_group_messages for update to authenticated
using (
  sender_id = (select auth.uid())
  and public.chat_group_member_role(group_id, (select auth.uid())) is not null
)
with check (
  sender_id = (select auth.uid())
  and public.chat_group_member_role(group_id, (select auth.uid())) is not null
);

drop policy if exists "Members read group messages" on public.chat_group_messages;
create policy "Members read group messages"
on public.chat_group_messages for select to authenticated
using (public.chat_group_member_role(group_id, (select auth.uid())) is not null);

drop policy if exists "Members send group messages as themselves" on public.chat_group_messages;
create policy "Members send group messages as themselves"
on public.chat_group_messages for insert to authenticated
with check (
  sender_id = (select auth.uid())
  and public.chat_group_member_role(group_id, (select auth.uid())) is not null
);

drop policy if exists "Group admins update group details" on public.chat_groups;
create policy "Group admins update group details"
on public.chat_groups for update to authenticated
using (public.chat_group_member_role(id, (select auth.uid())) in ('owner','admin'))
with check (public.chat_group_member_role(id, (select auth.uid())) in ('owner','admin'));

drop policy if exists "Members read their groups" on public.chat_groups;
create policy "Members read their groups"
on public.chat_groups for select to authenticated
using (public.chat_group_member_role(id, (select auth.uid())) is not null);

drop policy if exists "Requesters can cancel pending follow requests" on public.follow_requests;
create policy "Requesters can cancel pending follow requests"
on public.follow_requests for delete to authenticated
using (requester_id = (select auth.uid()) and status = 'pending');

drop policy if exists "Targets can respond to follow requests" on public.follow_requests;
create policy "Targets can respond to follow requests"
on public.follow_requests for update to authenticated
using (target_id = (select auth.uid()) and status = 'pending')
with check (target_id = (select auth.uid()) and status in ('accepted','rejected'));

drop policy if exists "Users can create own follow requests" on public.follow_requests;
create policy "Users can create own follow requests"
on public.follow_requests for insert to authenticated
with check (
  requester_id = (select auth.uid())
  and target_id <> (select auth.uid())
  and status = 'pending'
  and exists (
    select 1 from public.profiles p
    where p.id = follow_requests.target_id and p.is_private = true
  )
  and not exists (
    select 1 from public.user_blocks b
    where (b.blocker_id = (select auth.uid()) and b.blocked_user_id = follow_requests.target_id)
       or (b.blocker_id = follow_requests.target_id and b.blocked_user_id = (select auth.uid()))
  )
);

drop policy if exists "Users can view own follow requests" on public.follow_requests;
create policy "Users can view own follow requests"
on public.follow_requests for select to authenticated
using (requester_id = (select auth.uid()) or target_id = (select auth.uid()));

drop policy if exists "Users read own story reactions and story owner reactions" on public.story_reactions;
create policy "Users read own story reactions and story owner reactions"
on public.story_reactions for select to authenticated
using (
  actor_id = (select auth.uid())
  or exists (
    select 1 from public.stories s
    where s.id = story_reactions.story_id and s.user_id = (select auth.uid())
  )
);

drop policy if exists "Authenticated users can view active voice rooms" on public.voice_rooms;
create policy "Authenticated users can view active voice rooms"
on public.voice_rooms for select to authenticated
using (status = 'active' or host_id = (select auth.uid()));

drop policy if exists "Hosts can create voice rooms" on public.voice_rooms;
create policy "Hosts can create voice rooms"
on public.voice_rooms for insert to authenticated
with check (host_id = (select auth.uid()));

drop policy if exists "Hosts can update own voice rooms" on public.voice_rooms;
create policy "Hosts can update own voice rooms"
on public.voice_rooms for update to authenticated
using (host_id = (select auth.uid()))
with check (host_id = (select auth.uid()));

notify pgrst, 'reload schema';
