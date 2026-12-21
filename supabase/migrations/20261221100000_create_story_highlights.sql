create table if not exists public.story_highlights (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title varchar(24) not null check (char_length(trim(title)) between 1 and 24),
  cover_story_id uuid null references public.stories(id) on delete set null,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.story_highlight_items (
  id uuid primary key default gen_random_uuid(),
  highlight_id uuid not null references public.story_highlights(id) on delete cascade,
  story_id uuid not null references public.stories(id) on delete cascade,
  media_path text not null,
  audio_path text,
  media_type text not null check (media_type in ('image','video')),
  caption text,
  created_at timestamptz not null,
  position integer not null default 0,
  unique (highlight_id, story_id)
);

create index if not exists story_highlights_user_position_idx
  on public.story_highlights(user_id, position, created_at);
create index if not exists story_highlight_items_highlight_position_idx
  on public.story_highlight_items(highlight_id, position);

alter table public.story_highlights enable row level security;
alter table public.story_highlight_items enable row level security;

drop policy if exists "Users can read visible story highlights" on public.story_highlights;
create policy "Users can read visible story highlights"
on public.story_highlights for select to anon, authenticated
using (
  user_id = auth.uid()
  or exists (
    select 1 from public.profiles p
    where p.id = story_highlights.user_id
      and (
        coalesce(p.is_private, false) = false
        or exists (
          select 1 from public.user_follows f
          where f.follower_id = auth.uid() and f.following_id = story_highlights.user_id
        )
      )
  )
);

drop policy if exists "Owners manage their story highlights" on public.story_highlights;
create policy "Owners manage their story highlights"
on public.story_highlights for all to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists "Users can read visible highlight items" on public.story_highlight_items;
create policy "Users can read visible highlight items"
on public.story_highlight_items for select to anon, authenticated
using (
  exists (
    select 1 from public.story_highlights h
    join public.profiles p on p.id = h.user_id
    where h.id = story_highlight_items.highlight_id
      and (
        h.user_id = auth.uid()
        or coalesce(p.is_private, false) = false
        or exists (
          select 1 from public.user_follows f
          where f.follower_id = auth.uid() and f.following_id = h.user_id
        )
      )
  )
);

drop policy if exists "Owners manage their highlight items" on public.story_highlight_items;
create policy "Owners manage their highlight items"
on public.story_highlight_items for all to authenticated
using (
  exists (select 1 from public.story_highlights h where h.id = highlight_id and h.user_id = auth.uid())
)
with check (
  exists (select 1 from public.story_highlights h where h.id = highlight_id and h.user_id = auth.uid())
);

grant select, insert, update, delete on public.story_highlights to authenticated;
grant select, insert, update, delete on public.story_highlight_items to authenticated;
grant select on public.story_highlights, public.story_highlight_items to anon;
