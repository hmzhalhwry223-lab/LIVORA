-- LIVORA multi-account ownership foundation.
-- RELEASE CANDIDATE DRAFT. Reviewed against the current Production auth/profile inventory; apply only after the complete release checklist passes.

begin;

create table if not exists public.account_owners (
  id uuid primary key default gen_random_uuid(),
  pi_uid text not null unique,
  primary_auth_user_id uuid not null unique references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint account_owners_pi_uid_nonempty check (length(btrim(pi_uid)) > 0)
);

create table if not exists public.livora_accounts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.account_owners(id) on delete restrict,
  auth_user_id uuid not null unique references auth.users(id) on delete restrict,
  profile_id uuid not null unique references public.profiles(id) on delete restrict,
  account_type text not null,
  status text not null default 'active',
  created_at timestamptz not null default now(),
  constraint livora_accounts_type_check check (account_type in ('primary', 'sub')),
  constraint livora_accounts_status_check check (status in ('active', 'suspended', 'revoked')),
  constraint livora_accounts_auth_profile_match check (auth_user_id = profile_id)
);

create unique index if not exists livora_accounts_one_primary_per_owner
  on public.livora_accounts(owner_id)
  where account_type = 'primary';

create index if not exists livora_accounts_owner_status_idx
  on public.livora_accounts(owner_id, status);

-- Enforce the five-account limit under concurrent provisioning attempts.
-- Advisory transaction lock serializes inserts/activations for the same owner.
create or replace function public.enforce_livora_account_owner_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  account_count integer;
  primary_user_id uuid;
begin
  if tg_op = 'UPDATE' and new.owner_id <> old.owner_id then
    raise exception 'Changing account ownership is not allowed';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(new.owner_id::text, 0)
  );

  select ao.primary_auth_user_id
    into primary_user_id
    from public.account_owners ao
   where ao.id = new.owner_id
   for update;

  if primary_user_id is null then
    raise exception 'Account owner does not exist';
  end if;

  if new.account_type = 'primary' and new.auth_user_id <> primary_user_id then
    raise exception 'Primary account identity mismatch';
  end if;

  if new.account_type = 'sub' and new.auth_user_id = primary_user_id then
    raise exception 'Primary identity cannot be registered as a sub-account';
  end if;

  if new.status <> 'revoked' then
    select count(*)
      into account_count
      from public.livora_accounts la
     where la.owner_id = new.owner_id
       and la.status <> 'revoked'
       and (tg_op <> 'UPDATE' or la.id <> old.id);

    if account_count >= 5 then
      raise exception 'A Pi owner can have at most five active LIVORA accounts';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_livora_account_owner_limit
  on public.livora_accounts;

create trigger trg_enforce_livora_account_owner_limit
before insert or update of owner_id, auth_user_id, account_type, status
on public.livora_accounts
for each row
execute function public.enforce_livora_account_owner_limit();

-- Backfill only from server-controlled auth metadata. Abort on ambiguity or
-- missing profiles instead of guessing which identity should own existing data.
do $$
begin
  if exists (
    select 1
      from auth.users
     where nullif(btrim(raw_app_meta_data->>'pi_uid'), '') is null
  ) then
    raise exception 'Cannot backfill: an auth user is missing server-side pi_uid metadata';
  end if;

  if exists (
    select raw_app_meta_data->>'pi_uid'
      from auth.users
     group by raw_app_meta_data->>'pi_uid'
    having count(*) > 1
  ) then
    raise exception 'Cannot backfill: multiple auth users share one pi_uid; manual owner mapping is required';
  end if;

  if exists (
    select 1
      from auth.users u
      left join public.profiles p on p.id = u.id
     where p.id is null
  ) then
    raise exception 'Cannot backfill: an auth user has no matching profile';
  end if;
end;
$$;

insert into public.account_owners (pi_uid, primary_auth_user_id)
select
  btrim(u.raw_app_meta_data->>'pi_uid'),
  u.id
from auth.users u
on conflict (pi_uid) do nothing;

insert into public.livora_accounts (
  owner_id, auth_user_id, profile_id, account_type, status
)
select
  ao.id,
  u.id,
  p.id,
  'primary',
  'active'
from auth.users u
join public.profiles p on p.id = u.id
join public.account_owners ao
  on ao.pi_uid = btrim(u.raw_app_meta_data->>'pi_uid')
 and ao.primary_auth_user_id = u.id
on conflict (auth_user_id) do nothing;

-- These tables are server-managed. No browser role may read or mutate ownership.
alter table public.account_owners enable row level security;
alter table public.livora_accounts enable row level security;

revoke all on table public.account_owners from public, anon, authenticated;
revoke all on table public.livora_accounts from public, anon, authenticated;
grant all on table public.account_owners to service_role;
grant all on table public.livora_accounts to service_role;

revoke all on function public.enforce_livora_account_owner_limit() from public, anon, authenticated;
grant execute on function public.enforce_livora_account_owner_limit() to service_role;

comment on table public.account_owners is
  'Server-managed mapping from verified Pi identity to its primary LIVORA auth identity.';
comment on table public.livora_accounts is
  'Server-managed social accounts owned by one verified Pi identity; maximum five non-revoked accounts.';

commit;
