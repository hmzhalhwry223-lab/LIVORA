create table if not exists public.story_reactions (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.stories(id) on delete cascade,
  actor_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (story_id, actor_id)
);

alter table public.story_reactions enable row level security;

drop policy if exists "Users read own story reactions and story owner reactions" on public.story_reactions;
create policy "Users read own story reactions and story owner reactions"
on public.story_reactions for select to authenticated
using (
  actor_id = auth.uid()
  or exists (
    select 1 from public.stories s
    where s.id = story_reactions.story_id
      and s.user_id = auth.uid()
  )
);

create or replace function public.notify_story_reaction(p_story_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_owner uuid;
  v_inserted uuid;
begin
  if v_actor is null then raise exception 'Authentication required'; end if;
  select user_id into v_owner from public.stories
  where id = p_story_id and expires_at > now();
  if v_owner is null then raise exception 'Story not found or expired'; end if;
  if v_owner = v_actor then return; end if;

  insert into public.story_reactions (story_id, actor_id)
  values (p_story_id, v_actor)
  on conflict (story_id, actor_id) do nothing
  returning id into v_inserted;

  if v_inserted is not null then
    insert into public.notifications (user_id, actor_id, type, message)
    values (v_owner, v_actor, 'story_reaction', p_story_id::text);
  end if;
end;
$$;

revoke all on function public.notify_story_reaction(uuid) from public;
grant execute on function public.notify_story_reaction(uuid) to authenticated;
