create table if not exists public.voice_rooms (
  id uuid primary key default gen_random_uuid(),
  room_name text not null unique,
  title text not null check (char_length(title) between 1 and 80),
  host_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'active' check (status in ('active','ended')),
  participant_count integer not null default 0 check (participant_count >= 0),
  created_at timestamptz not null default now(),
  ended_at timestamptz
);
create index if not exists voice_rooms_active_created_idx on public.voice_rooms(status, created_at desc);
alter table public.voice_rooms enable row level security;
drop policy if exists "Authenticated users can view active voice rooms" on public.voice_rooms;
create policy "Authenticated users can view active voice rooms" on public.voice_rooms for select to authenticated using (status = 'active' or host_id = auth.uid());
drop policy if exists "Hosts can create voice rooms" on public.voice_rooms;
create policy "Hosts can create voice rooms" on public.voice_rooms for insert to authenticated with check (host_id = auth.uid());
drop policy if exists "Hosts can update own voice rooms" on public.voice_rooms;
create policy "Hosts can update own voice rooms" on public.voice_rooms for update to authenticated using (host_id = auth.uid()) with check (host_id = auth.uid());
grant select, insert, update on public.voice_rooms to authenticated;
