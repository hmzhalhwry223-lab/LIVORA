create or replace function private.can_view_user_story(content_owner_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog
as $function$
  select
    content_owner_id = (select auth.uid())
    or (
      exists (
        select 1
        from public.user_follows f
        where f.follower_id = (select auth.uid())
          and f.following_id = content_owner_id
      )
      and not exists (
        select 1
        from public.user_blocks b
        where (b.blocker_id = (select auth.uid()) and b.blocked_user_id = content_owner_id)
           or (b.blocker_id = content_owner_id and b.blocked_user_id = (select auth.uid()))
      )
    );
$function$;

revoke all on function private.can_view_user_story(uuid) from public;
grant execute on function private.can_view_user_story(uuid) to anon, authenticated;

drop policy if exists "Stories visible to public or accepted followers" on public.stories;
create policy "Stories visible to followers only"
on public.stories for select to anon, authenticated
using (expires_at > now() and private.can_view_user_story(user_id));

drop policy if exists "Users can read visible story highlights" on public.story_highlights;
create policy "Users can read visible story highlights"
on public.story_highlights for select to anon, authenticated
using (user_id = (select auth.uid()) or private.can_view_user_story(user_id));

drop policy if exists "Users can read visible highlight items" on public.story_highlight_items;
create policy "Users can read visible highlight items"
on public.story_highlight_items for select to anon, authenticated
using (
  exists (
    select 1 from public.story_highlights h
    where h.id = story_highlight_items.highlight_id
      and (h.user_id = (select auth.uid()) or private.can_view_user_story(h.user_id))
  )
);

drop policy if exists "LIVORA post media visible to allowed viewers" on storage.objects;
create policy "LIVORA post media visible to allowed viewers"
on storage.objects for select to anon, authenticated
using (
  bucket_id = 'livora-post-media'
  and case
    when (storage.foldername(name))[2] = 'stories'
      then private.can_view_user_story(((storage.foldername(name))[1])::uuid)
    else private.can_view_user_content(((storage.foldername(name))[1])::uuid)
  end
);

notify pgrst, 'reload schema';
