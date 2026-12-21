drop policy if exists "Owners manage their story highlights" on public.story_highlights;
drop policy if exists "Owners create their story highlights" on public.story_highlights;
drop policy if exists "Owners update their story highlights" on public.story_highlights;
drop policy if exists "Owners delete their story highlights" on public.story_highlights;
create policy "Owners create their story highlights" on public.story_highlights
for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Owners update their story highlights" on public.story_highlights
for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Owners delete their story highlights" on public.story_highlights
for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists "Owners manage their highlight items" on public.story_highlight_items;
drop policy if exists "Owners create their highlight items" on public.story_highlight_items;
drop policy if exists "Owners update their highlight items" on public.story_highlight_items;
drop policy if exists "Owners delete their highlight items" on public.story_highlight_items;
create policy "Owners create their highlight items" on public.story_highlight_items
for insert to authenticated with check (
  exists (select 1 from public.story_highlights h where h.id = highlight_id and h.user_id = (select auth.uid()))
);
create policy "Owners update their highlight items" on public.story_highlight_items
for update to authenticated
using (exists (select 1 from public.story_highlights h where h.id = highlight_id and h.user_id = (select auth.uid())))
with check (exists (select 1 from public.story_highlights h where h.id = highlight_id and h.user_id = (select auth.uid())));
create policy "Owners delete their highlight items" on public.story_highlight_items
for delete to authenticated using (
  exists (select 1 from public.story_highlights h where h.id = highlight_id and h.user_id = (select auth.uid()))
);

drop policy if exists "Users can read visible story highlights" on public.story_highlights;
create policy "Users can read visible story highlights" on public.story_highlights
for select to anon, authenticated using (
  user_id = (select auth.uid()) or private.can_view_user_content(user_id)
);
drop policy if exists "Users can read visible highlight items" on public.story_highlight_items;
create policy "Users can read visible highlight items" on public.story_highlight_items
for select to anon, authenticated using (
  exists (
    select 1 from public.story_highlights h
    where h.id = story_highlight_items.highlight_id
      and (h.user_id = (select auth.uid()) or private.can_view_user_content(h.user_id))
  )
);

create index if not exists story_highlights_cover_story_id_idx on public.story_highlights(cover_story_id);
create index if not exists story_highlight_items_story_id_idx on public.story_highlight_items(story_id);
