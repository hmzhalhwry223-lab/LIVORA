create table if not exists public.chat_conversation_settings (
  user_id uuid not null references auth.users(id) on delete cascade,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  is_pinned boolean not null default false,
  is_muted boolean not null default false,
  is_archived boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, conversation_id)
);

create index if not exists chat_conversation_settings_user_updated_idx
  on public.chat_conversation_settings(user_id, updated_at desc);

alter table public.chat_conversation_settings enable row level security;

create policy "Users read own chat settings"
on public.chat_conversation_settings for select to authenticated
using (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.conversations c
    where c.id = conversation_id
      and ((select auth.uid()) = c.participant_1 or (select auth.uid()) = c.participant_2)
  )
);

create policy "Users create own chat settings"
on public.chat_conversation_settings for insert to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.conversations c
    where c.id = conversation_id
      and ((select auth.uid()) = c.participant_1 or (select auth.uid()) = c.participant_2)
  )
);

create policy "Users update own chat settings"
on public.chat_conversation_settings for update to authenticated
using (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.conversations c
    where c.id = conversation_id
      and ((select auth.uid()) = c.participant_1 or (select auth.uid()) = c.participant_2)
  )
)
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.conversations c
    where c.id = conversation_id
      and ((select auth.uid()) = c.participant_1 or (select auth.uid()) = c.participant_2)
  )
);

create policy "Users delete own chat settings"
on public.chat_conversation_settings for delete to authenticated
using (user_id = (select auth.uid()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'livora-chat-media',
  'livora-chat-media',
  false,
  26214400,
  array[
    'image/jpeg','image/png','image/webp','image/gif',
    'audio/webm','audio/ogg','audio/mp4','audio/mpeg','audio/wav','audio/aac',
    'video/mp4','video/webm','video/quicktime',
    'application/pdf','text/plain'
  ]
)
on conflict (id) do update set
  public = false,
  file_size_limit = 26214400,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Chat participants upload their own chat media"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'livora-chat-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (
    select 1 from public.conversations c
    where c.id::text = (storage.foldername(name))[2]
      and ((select auth.uid()) = c.participant_1 or (select auth.uid()) = c.participant_2)
  )
);

create policy "Chat participants read chat media"
on storage.objects for select to authenticated
using (
  bucket_id = 'livora-chat-media'
  and exists (
    select 1 from public.conversations c
    where c.id::text = (storage.foldername(name))[2]
      and ((select auth.uid()) = c.participant_1 or (select auth.uid()) = c.participant_2)
  )
);

create policy "Chat owners delete their uploaded chat media"
on storage.objects for delete to authenticated
using (
  bucket_id = 'livora-chat-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
