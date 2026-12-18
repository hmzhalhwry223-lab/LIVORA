-- LIVORA group messaging foundation. Individual conversations/messages remain untouched.
create table if not exists public.chat_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  description text not null default '' check (char_length(description) <= 500),
  avatar_url text,
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.chat_group_members (
  group_id uuid not null references public.chat_groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','admin','member')),
  added_by uuid references public.profiles(id) on delete set null,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create table if not exists public.chat_group_messages (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.chat_groups(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  reply_to_message_id uuid references public.chat_group_messages(id) on delete set null,
  constraint chat_group_message_content_length check (char_length(content) <= 12000)
);

create index if not exists chat_group_members_user_idx on public.chat_group_members(user_id, joined_at desc);
create index if not exists chat_group_messages_group_created_idx on public.chat_group_messages(group_id, created_at desc);
create index if not exists chat_groups_created_by_idx on public.chat_groups(created_by, created_at desc);

create or replace function public.add_chat_group_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.chat_group_members(group_id, user_id, role, added_by)
  values (new.id, new.created_by, 'owner', new.created_by);
  return new;
end;
$$;

drop trigger if exists chat_group_owner_after_insert on public.chat_groups;
create trigger chat_group_owner_after_insert
after insert on public.chat_groups
for each row execute function public.add_chat_group_owner();

alter table public.chat_groups enable row level security;
alter table public.chat_group_members enable row level security;
alter table public.chat_group_messages enable row level security;

drop policy if exists "Members read their groups" on public.chat_groups;
create policy "Members read their groups"
on public.chat_groups for select to authenticated
using (exists (
  select 1 from public.chat_group_members m
  where m.group_id = chat_groups.id and m.user_id = (select auth.uid())
));

drop policy if exists "Authenticated users create groups as themselves" on public.chat_groups;
create policy "Authenticated users create groups as themselves"
on public.chat_groups for insert to authenticated
with check (created_by = (select auth.uid()));

drop policy if exists "Group admins update group details" on public.chat_groups;
create policy "Group admins update group details"
on public.chat_groups for update to authenticated
using (exists (
  select 1 from public.chat_group_members m
  where m.group_id = chat_groups.id and m.user_id = (select auth.uid())
    and m.role in ('owner','admin')
))
with check (exists (
  select 1 from public.chat_group_members m
  where m.group_id = chat_groups.id and m.user_id = (select auth.uid())
    and m.role in ('owner','admin')
));

drop policy if exists "Members read group membership" on public.chat_group_members;
create policy "Members read group membership"
on public.chat_group_members for select to authenticated
using (exists (
  select 1 from public.chat_group_members mine
  where mine.group_id = chat_group_members.group_id and mine.user_id = (select auth.uid())
));

drop policy if exists "Members read group messages" on public.chat_group_messages;
create policy "Members read group messages"
on public.chat_group_messages for select to authenticated
using (exists (
  select 1 from public.chat_group_members m
  where m.group_id = chat_group_messages.group_id and m.user_id = (select auth.uid())
));

drop policy if exists "Members send group messages as themselves" on public.chat_group_messages;
create policy "Members send group messages as themselves"
on public.chat_group_messages for insert to authenticated
with check (
  sender_id = (select auth.uid())
  and exists (
    select 1 from public.chat_group_members m
    where m.group_id = chat_group_messages.group_id and m.user_id = (select auth.uid())
  )
);

drop policy if exists "Authors edit their group messages" on public.chat_group_messages;
create policy "Authors edit their group messages"
on public.chat_group_messages for update to authenticated
using (
  sender_id = (select auth.uid())
  and exists (
    select 1 from public.chat_group_members m
    where m.group_id = chat_group_messages.group_id and m.user_id = (select auth.uid())
  )
)
with check (
  sender_id = (select auth.uid())
  and exists (
    select 1 from public.chat_group_members m
    where m.group_id = chat_group_messages.group_id and m.user_id = (select auth.uid())
  )
);

drop policy if exists "Authors and group admins delete group messages" on public.chat_group_messages;
create policy "Authors and group admins delete group messages"
on public.chat_group_messages for delete to authenticated
using (
  sender_id = (select auth.uid())
  or exists (
    select 1 from public.chat_group_members m
    where m.group_id = chat_group_messages.group_id
      and m.user_id = (select auth.uid()) and m.role in ('owner','admin')
  )
);

create or replace function public.add_chat_group_members(p_group_id uuid, p_user_ids uuid[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_added integer;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if not exists (
    select 1 from public.chat_group_members m
    where m.group_id = p_group_id and m.user_id = auth.uid()
      and m.role in ('owner','admin')
  ) then
    raise exception 'Only group admins can add members';
  end if;
  if p_user_ids is null or cardinality(p_user_ids) = 0 then
    return 0;
  end if;
  if cardinality(p_user_ids) > 100 then
    raise exception 'A maximum of 100 users can be added at once';
  end if;
  insert into public.chat_group_members(group_id, user_id, role, added_by)
  select p_group_id, p.id, 'member', auth.uid()
  from public.profiles p
  where p.id = any(p_user_ids)
    and p.id <> auth.uid()
    and not exists (
      select 1 from public.user_blocks b
      where (b.blocker_id = auth.uid() and b.blocked_user_id = p.id)
         or (b.blocker_id = p.id and b.blocked_user_id = auth.uid())
    )
  on conflict (group_id, user_id) do nothing;
  get diagnostics v_added = row_count;
  return v_added;
end;
$$;

revoke all on function public.add_chat_group_members(uuid, uuid[]) from public;
grant execute on function public.add_chat_group_members(uuid, uuid[]) to authenticated;

grant select, insert, update on public.chat_groups to authenticated;
grant select on public.chat_group_members to authenticated;
grant select, insert, update, delete on public.chat_group_messages to authenticated;

do $$
begin
  alter publication supabase_realtime add table public.chat_groups;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.chat_group_members;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.chat_group_messages;
exception when duplicate_object then null;
end $$;
