create policy "Users can read their own story views"
on public.story_views
for select
to authenticated
using (viewer_id = (select auth.uid()));
