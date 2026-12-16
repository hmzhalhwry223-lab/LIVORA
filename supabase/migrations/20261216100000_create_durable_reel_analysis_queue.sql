
create extension if not exists pgmq;

do $$
begin
  if not exists (
    select 1 from pgmq.list_queues() where queue_name = 'reel_analysis'
  ) then
    perform pgmq.create('reel_analysis');
  end if;
end
$$;

create table if not exists public.reel_analysis_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  post_id uuid not null unique references public.posts(id) on delete cascade,
  media_url text not null,
  status text not null default 'queued'
    check (status in ('queued', 'processing', 'completed', 'failed')),
  attempts integer not null default 0 check (attempts >= 0),
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists reel_analysis_jobs_user_status_idx
  on public.reel_analysis_jobs(user_id, status, created_at desc);

alter table public.reel_analysis_jobs enable row level security;

drop policy if exists "Users can view their own reel analysis jobs"
  on public.reel_analysis_jobs;

create policy "Users can view their own reel analysis jobs"
  on public.reel_analysis_jobs
  for select
  to authenticated
  using (auth.uid() = user_id);

grant select on public.reel_analysis_jobs to authenticated;
revoke insert, update, delete on public.reel_analysis_jobs from anon, authenticated;

create or replace function public.enqueue_reel_analysis(p_post_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public, pgmq, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_media_url text;
  v_job_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  select media_url into v_media_url
  from public.posts
  where id = p_post_id and user_id = v_user_id;

  if v_media_url is null then
    raise exception 'Reel not found or not owned by user';
  end if;

  insert into public.reel_analysis_jobs (user_id, post_id, media_url)
  values (v_user_id, p_post_id, v_media_url)
  on conflict (post_id) do update
    set status = 'queued',
        attempts = 0,
        last_error = null,
        media_url = excluded.media_url,
        updated_at = now()
    where public.reel_analysis_jobs.status = 'failed'
  returning id into v_job_id;

  if v_job_id is null then
    select id into v_job_id
    from public.reel_analysis_jobs
    where post_id = p_post_id;
    return v_job_id;
  end if;

  perform pgmq.send('reel_analysis', jsonb_build_object('job_id', v_job_id));
  return v_job_id;
end;
$$;

revoke all on function public.enqueue_reel_analysis(uuid) from public, anon;
grant execute on function public.enqueue_reel_analysis(uuid) to authenticated;

create or replace function public.read_reel_analysis_queue(p_limit integer default 3)
returns table (
  msg_id bigint,
  read_ct integer,
  enqueued_at timestamptz,
  vt timestamptz,
  message jsonb
)
language sql
security definer
set search_path = public, pgmq, pg_temp
as $$
  select q.msg_id, q.read_ct, q.enqueued_at, q.vt, q.message
  from pgmq.read('reel_analysis', 600, greatest(1, least(p_limit, 3))) q;
$$;

revoke all on function public.read_reel_analysis_queue(integer) from public, anon, authenticated;
grant execute on function public.read_reel_analysis_queue(integer) to service_role;

create or replace function public.ack_reel_analysis_queue(p_msg_id bigint)
returns boolean
language sql
security definer
set search_path = public, pgmq, pg_temp
as $$
  select pgmq.delete('reel_analysis', p_msg_id);
$$;

revoke all on function public.ack_reel_analysis_queue(bigint) from public, anon, authenticated;
grant execute on function public.ack_reel_analysis_queue(bigint) to service_role;
