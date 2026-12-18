create or replace function public.has_reacted_to_story(p_story_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.story_reactions r
    join public.stories s on s.id = r.story_id
    where r.story_id = p_story_id
      and r.actor_id = auth.uid()
      and s.expires_at > now()
  );
$$;

revoke all on function public.has_reacted_to_story(uuid) from public;
grant execute on function public.has_reacted_to_story(uuid) to authenticated;
