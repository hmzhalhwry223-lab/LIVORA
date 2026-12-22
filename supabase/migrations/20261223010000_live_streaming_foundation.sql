-- LIVORA live-streaming metadata and persistent chat foundation.
-- Applied first to the isolated LIVORA-MULTIACCOUNT-TEST project.

create table if not exists public.live_streams (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  description text not null default '' check (char_length(description) <= 500),
  category text not null default 'chat' check (category in ('chat','games','music','sports','other')),
  status text not null default 'live' check (status in ('live','ended','failed')),
  ingest_path text,
  playback_path text,
  viewer_count integer not null default 0 check (viewer_count >= 0),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint live_streams_end_state check (
    (status = 'live' and ended_at is null) or
    (status in ('ended','failed') and ended_at is not null)
  )
);

create index if not exists live_streams_status_started_idx
  on public.live_streams (status, started_at desc);
create index if not exists live_streams_host_started_idx
  on public.live_streams (host_id, started_at desc);

create table if not exists public.live_chat_messages (
  id uuid primary key default gen_random_uuid(),
  stream_id uuid not null references public.live_streams(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists live_chat_stream_created_idx
  on public.live_chat_messages (stream_id, created_at desc);

alter table public.live_streams enable row level security;
alter table public.live_chat_messages enable row level security;

drop policy if exists "Active accounts view live streams" on public.live_streams;
create policy "Active accounts view live streams"
  on public.live_streams for select to authenticated
  using (
    private.is_livora_account_active()
    and (status = 'live' or host_id = (select auth.uid()))
  );

drop policy if exists "Active accounts create own live streams" on public.live_streams;
create policy "Active accounts create own live streams"
  on public.live_streams for insert to authenticated
  with check (
    private.is_livora_account_active()
    and host_id = (select auth.uid())
  );

drop policy if exists "Hosts update own live streams" on public.live_streams;
create policy "Hosts update own live streams"
  on public.live_streams for update to authenticated
  using (
    private.is_livora_account_active()
    and host_id = (select auth.uid())
  )
  with check (
    private.is_livora_account_active()
    and host_id = (select auth.uid())
  );

drop policy if exists "Active accounts read chat for visible streams" on public.live_chat_messages;
create policy "Active accounts read chat for visible streams"
  on public.live_chat_messages for select to authenticated
  using (
    private.is_livora_account_active()
    and exists (
      select 1 from public.live_streams s
      where s.id = stream_id
        and (s.status = 'live' or s.host_id = (select auth.uid()))
    )
  );

drop policy if exists "Active accounts send chat to live streams" on public.live_chat_messages;
create policy "Active accounts send chat to live streams"
  on public.live_chat_messages for insert to authenticated
  with check (
    private.is_livora_account_active()
    and sender_id = (select auth.uid())
    and exists (
      select 1 from public.live_streams s
      where s.id = stream_id and s.status = 'live'
    )
  );

grant select, insert, update on public.live_streams to authenticated;
grant select, insert on public.live_chat_messages to authenticated;

-- Keep chat realtime updates available to authenticated clients.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1
       from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'live_chat_messages'
     ) then
    alter publication supabase_realtime add table public.live_chat_messages;
  end if;
end
$$;
