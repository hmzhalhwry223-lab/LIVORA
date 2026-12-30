-- Atomic comment gifts for LIVORA.
-- Gifts debit the sender's token wallet exactly once and are attached to a comment.
begin;

create table if not exists public.comment_gifts (
  id uuid primary key default gen_random_uuid(),
  comment_id uuid not null references public.comments(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  receiver_id uuid not null references auth.users(id) on delete cascade,
  gift_key text not null check (gift_key in ('rose','heart','diamond','sunflower','star','crown','rocket','trophy')),
  token_amount integer not null check (token_amount > 0),
  idempotency_key uuid not null unique,
  created_at timestamptz not null default now(),
  constraint comment_gifts_not_self check (sender_id <> receiver_id)
);

create index if not exists comment_gifts_comment_created_idx
  on public.comment_gifts(comment_id, created_at);

alter table public.comment_gifts enable row level security;
revoke all on public.comment_gifts from anon, authenticated;
grant select on public.comment_gifts to authenticated;

drop policy if exists "Visible comment gifts follow comment visibility" on public.comment_gifts;
create policy "Visible comment gifts follow comment visibility"
  on public.comment_gifts for select to authenticated
  using (
    exists (
      select 1 from public.comments c
      where c.id = comment_gifts.comment_id
    )
  );

create or replace function public.send_comment_gift(
  p_comment_id uuid,
  p_gift_key text,
  p_idempotency_key uuid
)
returns table (
  gift_id uuid,
  comment_id uuid,
  sender_id uuid,
  receiver_id uuid,
  gift_key text,
  token_amount integer,
  balance_after bigint,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_sender uuid := auth.uid();
  v_receiver uuid;
  v_amount integer;
  v_balance bigint;
  v_existing public.comment_gifts%rowtype;
  v_created public.comment_gifts%rowtype;
begin
  if v_sender is null then
    raise exception 'Authentication required';
  end if;
  if not private.is_livora_account_active() then
    raise exception 'LIVORA account is inactive';
  end if;
  if p_idempotency_key is null then
    raise exception 'An idempotency key is required';
  end if;

  v_amount := case p_gift_key
    when 'rose' then 10
    when 'heart' then 25
    when 'sunflower' then 50
    when 'star' then 75
    when 'diamond' then 100
    when 'crown' then 150
    when 'rocket' then 250
    when 'trophy' then 500
    else null
  end;
  if v_amount is null then
    raise exception 'Unsupported gift';
  end if;

  select p.user_id into v_receiver
  from public.comments c
  join public.posts p on p.id = c.post_id
  where c.id = p_comment_id
  for share of c, p;

  if v_receiver is null then
    raise exception 'Comment or post author not found';
  end if;
  if v_receiver = v_sender then
    raise exception 'You cannot send a gift to your own post';
  end if;

  select * into v_existing
  from public.comment_gifts g
  where g.idempotency_key = p_idempotency_key;

  if found then
    if v_existing.sender_id <> v_sender then
      raise exception 'Idempotency key belongs to another account';
    end if;
    select w.balance_tokens into v_balance
    from public.token_wallets w where w.user_id = v_sender;
    return query select v_existing.id, v_existing.comment_id, v_existing.sender_id,
      v_existing.receiver_id, v_existing.gift_key, v_existing.token_amount,
      coalesce(v_balance, 0), v_existing.created_at;
    return;
  end if;

  select w.balance_tokens into v_balance
  from public.token_wallets w
  where w.user_id = v_sender
  for update;

  if not found then
    raise exception 'Token wallet not found';
  end if;

  -- Recheck after acquiring the wallet lock so concurrent retries with the
  -- same idempotency key cannot debit twice.
  select * into v_existing
  from public.comment_gifts g
  where g.idempotency_key = p_idempotency_key;
  if found then
    if v_existing.sender_id <> v_sender then
      raise exception 'Idempotency key belongs to another account';
    end if;
    return query select v_existing.id, v_existing.comment_id, v_existing.sender_id,
      v_existing.receiver_id, v_existing.gift_key, v_existing.token_amount,
      v_balance, v_existing.created_at;
    return;
  end if;

  if v_balance < v_amount then
    raise exception 'Insufficient token balance';
  end if;

  update public.token_wallets
  set balance_tokens = balance_tokens - v_amount,
      updated_at = now()
  where user_id = v_sender
  returning balance_tokens into v_balance;

  insert into public.comment_gifts (
    comment_id, sender_id, receiver_id, gift_key, token_amount, idempotency_key
  ) values (
    p_comment_id, v_sender, v_receiver, p_gift_key, v_amount, p_idempotency_key
  )
  returning * into v_created;

  insert into public.token_wallet_transactions (
    user_id, amount_tokens, direction, reason, reference_id, description
  ) values (
    v_sender, v_amount, 'debit', 'gift_sent', v_created.id::text,
    'Comment gift: ' || p_gift_key
  );

  return query select v_created.id, v_created.comment_id, v_created.sender_id,
    v_created.receiver_id, v_created.gift_key, v_created.token_amount,
    v_balance, v_created.created_at;
end;
$function$;

revoke all on function public.send_comment_gift(uuid, text, uuid) from public, anon;
grant execute on function public.send_comment_gift(uuid, text, uuid) to authenticated;

commit;
