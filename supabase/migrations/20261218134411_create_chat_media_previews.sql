create table if not exists public.chat_media_previews (
  message_id uuid primary key references public.messages(id) on delete cascade,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  poster_path text not null,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint chat_media_previews_poster_path_length check (char_length(poster_path) between 1 and 1024)
);

create index if not exists chat_media_previews_conversation_created_idx
  on public.chat_media_previews (conversation_id, created_at desc);

alter table public.chat_media_previews enable row level security;

drop policy if exists "Chat participants read media previews" on public.chat_media_previews;
create policy "Chat participants read media previews"
on public.chat_media_previews for select to authenticated
using (
  exists (
    select 1 from public.conversations c
    where c.id = conversation_id
      and ((select auth.uid()) = c.participant_1 or (select auth.uid()) = c.participant_2)
  )
);

drop policy if exists "Chat participants create media previews" on public.chat_media_previews;
create policy "Chat participants create media previews"
on public.chat_media_previews for insert to authenticated
with check (
  created_by = (select auth.uid())
  and poster_path like ((select auth.uid())::text || '/' || conversation_id::text || '/posters/%')
  and exists (
    select 1 from public.conversations c
    where c.id = conversation_id
      and ((select auth.uid()) = c.participant_1 or (select auth.uid()) = c.participant_2)
  )
  and exists (
    select 1 from public.messages m
    where m.id = message_id
      and m.conversation_id = chat_media_previews.conversation_id
      and (m.content like 'LIVORA_CHAT_MEDIA::%' or m.content like 'LIVORA_REEL_SHARE::%')
  )
);

grant select, insert on public.chat_media_previews to authenticated;
