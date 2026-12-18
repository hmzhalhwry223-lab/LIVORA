alter table public.notifications drop constraint if exists notifications_type_check;
alter table public.notifications add constraint notifications_type_check
  check (type = any (array['like','comment','comment_like','follow','system','message','story_reaction']::text[]));

create or replace function public.notify_story_reaction(p_story_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_owner uuid;
begin
  if v_actor is null then
    raise exception 'Authentication required';
  end if;

  select user_id into v_owner
  from public.stories
  where id = p_story_id
    and expires_at > now();

  if v_owner is null then
    raise exception 'Story not found or expired';
  end if;

  if v_owner = v_actor then
    return;
  end if;

  delete from public.notifications
  where user_id = v_owner
    and actor_id = v_actor
    and type = 'story_reaction'
    and message = p_story_id::text;

  insert into public.notifications (user_id, actor_id, type, message)
  values (v_owner, v_actor, 'story_reaction', p_story_id::text);
end;
$$;

revoke all on function public.notify_story_reaction(uuid) from public;
grant execute on function public.notify_story_reaction(uuid) to authenticated;
