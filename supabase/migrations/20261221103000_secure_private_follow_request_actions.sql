create or replace function public.send_private_follow_request(p_target_id uuid)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog
as $function$
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if not private.is_livora_account_active() then raise exception 'Active LIVORA account required'; end if;
  if p_target_id is null or p_target_id = auth.uid() then raise exception 'Invalid follow target'; end if;
  if not exists (select 1 from public.profiles p where p.id = p_target_id and p.is_private = true) then
    raise exception 'Target is not a private account';
  end if;
  if exists (
    select 1 from public.user_blocks b
    where (b.blocker_id = auth.uid() and b.blocked_user_id = p_target_id)
       or (b.blocker_id = p_target_id and b.blocked_user_id = auth.uid())
  ) then raise exception 'Follow request is not allowed'; end if;
  if exists (select 1 from public.user_follows f where f.follower_id = auth.uid() and f.following_id = p_target_id) then
    return true;
  end if;
  insert into public.follow_requests (requester_id, target_id, status)
  select auth.uid(), p_target_id, 'pending'
  where not exists (
    select 1 from public.follow_requests r
    where r.requester_id = auth.uid() and r.target_id = p_target_id and r.status = 'pending'
  );
  return true;
end;
$function$;

create or replace function public.cancel_own_follow_request(p_target_id uuid)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog
as $function$
declare deleted_count integer;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if not private.is_livora_account_active() then raise exception 'Active LIVORA account required'; end if;
  delete from public.follow_requests
   where requester_id = auth.uid() and target_id = p_target_id and status = 'pending';
  get diagnostics deleted_count = row_count;
  return deleted_count > 0;
end;
$function$;

revoke all on function public.send_private_follow_request(uuid) from public, anon;
grant execute on function public.send_private_follow_request(uuid) to authenticated;
revoke all on function public.cancel_own_follow_request(uuid) from public, anon;
grant execute on function public.cancel_own_follow_request(uuid) to authenticated;
notify pgrst, 'reload schema';
