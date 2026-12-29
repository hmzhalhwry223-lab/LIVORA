-- LIVORA token wallet foundation (test environment)
-- One independent wallet per authenticated LIVORA account.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists public.token_wallets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  balance_tokens bigint not null default 0 check (balance_tokens >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.token_wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount_tokens bigint not null check (amount_tokens > 0),
  direction text not null check (direction in ('credit','debit')),
  reason text not null check (reason in ('purchase','gift_sent','gift_received','admin_adjustment','refund')),
  pi_amount numeric(18,8),
  pi_tx_hash text unique,
  reference_id text,
  description text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists token_wallet_transactions_user_created_idx
  on public.token_wallet_transactions(user_id, created_at desc);

-- Store price as configuration so it can be raised later without changing app code.
create table if not exists public.token_store_settings (
  id boolean primary key default true check (id = true),
  pi_per_100_tokens numeric(18,8) not null default 0.5 check (pi_per_100_tokens > 0),
  updated_at timestamptz not null default now()
);

insert into public.token_store_settings (id, pi_per_100_tokens)
values (true, 0.5)
on conflict (id) do nothing;

insert into public.token_wallets (user_id)
select p.id from public.profiles p
on conflict (user_id) do nothing;

alter table public.token_wallets enable row level security;
alter table public.token_wallet_transactions enable row level security;
alter table public.token_store_settings enable row level security;

revoke all on public.token_wallets from anon, authenticated;
revoke all on public.token_wallet_transactions from anon, authenticated;
revoke all on public.token_store_settings from anon, authenticated;

grant select on public.token_wallets to authenticated;
grant select on public.token_wallet_transactions to authenticated;
grant select on public.token_store_settings to authenticated;

drop policy if exists "Users can read their own token wallet" on public.token_wallets;
create policy "Users can read their own token wallet"
  on public.token_wallets for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can read their own token transactions" on public.token_wallet_transactions;
create policy "Users can read their own token transactions"
  on public.token_wallet_transactions for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Authenticated users can read token store settings" on public.token_store_settings;
create policy "Authenticated users can read token store settings"
  on public.token_store_settings for select to authenticated
  using (true);

create or replace function private.ensure_token_wallet_for_profile()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  insert into public.token_wallets (user_id)
  values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

revoke all on function private.ensure_token_wallet_for_profile() from public, anon, authenticated;

drop trigger if exists ensure_token_wallet_after_profile_insert on public.profiles;
create trigger ensure_token_wallet_after_profile_insert
  after insert on public.profiles
  for each row execute function private.ensure_token_wallet_for_profile();
