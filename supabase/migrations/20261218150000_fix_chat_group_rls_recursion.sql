-- Break recursive RLS checks by evaluating membership through SECURITY DEFINER helpers.
create or replace function public.chat_group_member_role(p_group_id uuid, p_user_id uuid default auth.uid())
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select m.role
  from public.chat_group_members m
  where m.group_id = p_group_id and m.user_id = p_user_id
  limit 1;
$$;

revoke all on function public.chat_group_member_role(uuid, uuid) from public;
grant execute on function public.chat_group_member_role(uuid, uuid) to authenticated;

drop policy if exists "Members read their groups" on public.chat_groups;
create policy "Members read their groups"
on public.chat_groups for select to authenticated
using (public.chat_group_member_role(id, auth.uid()) is not null);

drop policy if exists "Group admins update group details" on public.chat_groups;
create policy "Group admins update group details"
on public.chat_groups for update to authenticated
using (public.chat_group_member_role(id, auth.uid()) in ('owner','admin'))
with check (public.chat_group_member_role(id, auth.uid()) in ('owner','admin'));

drop policy if exists "Members read group membership" on public.chat_group_members;
create policy "Members read group membership"
on public.chat_group_members for select to authenticated
using (public.chat_group_member_role(group_id, auth.uid()) is not null);

drop policy if exists "Members read group messages" on public.chat_group_messages;
create policy "Members read group messages"
on public.chat_group_messages for select to authenticated
using (public.chat_group_member_role(group_id, auth.uid()) is not null);

drop policy if exists "Members send group messages as themselves" on public.chat_group_messages;
create policy "Members send group messages as themselves"
on public.chat_group_messages for insert to authenticated
with check (sender_id = auth.uid() and public.chat_group_member_role(group_id, auth.uid()) is not null);

drop policy if exists "Authors edit their group messages" on public.chat_group_messages;
create policy "Authors edit their group messages"
on public.chat_group_messages for update to authenticated
using (sender_id = auth.uid() and public.chat_group_member_role(group_id, auth.uid()) is not null)
with check (sender_id = auth.uid() and public.chat_group_member_role(group_id, auth.uid()) is not null);

drop policy if exists "Authors and group admins delete group messages" on public.chat_group_messages;
create policy "Authors and group admins delete group messages"
on public.chat_group_messages for delete to authenticated
using (sender_id = auth.uid() or public.chat_group_member_role(group_id, auth.uid()) in ('owner','admin'));
