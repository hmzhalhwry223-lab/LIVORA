-- Allow the same audience that can read public comments to read their attached gifts.
-- The previous policy/grant only allowed the authenticated Postgres role, while
-- Pi Browser sessions may read public feed data through the anon role.
begin;

grant select on public.comment_gifts to anon, authenticated;

drop policy if exists "Visible comment gifts follow comment visibility" on public.comment_gifts;
create policy "Visible comment gifts follow comment visibility"
  on public.comment_gifts for select to anon, authenticated
  using (
    exists (
      select 1
      from public.comments c
      where c.id = comment_gifts.comment_id
    )
  );

commit;
