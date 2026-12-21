-- Persist per-account notification visibility preferences.
-- The existing user_privacy_settings RLS policies restrict rows to auth.uid() = user_id.
alter table public.user_privacy_settings
  add column if not exists notify_likes boolean not null default true,
  add column if not exists notify_comments boolean not null default true,
  add column if not exists notify_follows boolean not null default true,
  add column if not exists notify_stories boolean not null default true,
  add column if not exists notify_system boolean not null default true;
