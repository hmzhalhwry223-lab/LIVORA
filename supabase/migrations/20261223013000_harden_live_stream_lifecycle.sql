-- Prevent clients from creating or promoting database-only streams as live.
-- A trusted media-server lifecycle callback must be the only path to status='live'.

alter table public.live_streams
  alter column status set default 'preparing';

alter table public.live_streams
  drop constraint if exists live_streams_status_check;

alter table public.live_streams
  add constraint live_streams_status_check
  check (status in ('preparing', 'live', 'ended', 'failed'));

alter table public.live_streams
  drop constraint if exists live_streams_end_state;

alter table public.live_streams
  add constraint live_streams_end_state check (
    (status in ('preparing', 'live') and ended_at is null) or
    (status in ('ended', 'failed') and ended_at is not null)
  );

drop policy if exists "Active accounts create own live streams" on public.live_streams;
create policy "Active accounts create own live streams"
  on public.live_streams for insert to authenticated
  with check (
    private.is_livora_account_active()
    and host_id = (select auth.uid())
    and status = 'preparing'
    and ended_at is null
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
    and status in ('preparing', 'ended', 'failed')
    and (
      (status = 'preparing' and ended_at is null) or
      (status in ('ended', 'failed') and ended_at is not null)
    )
  );
