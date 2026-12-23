-- Keep follow-request cancellation aligned with the active-account guard.
-- A pending-deletion or otherwise inactive account must not mutate social state.

create or replace function public.cancel_own_follow_request(p_target_id uuid)
returns boolean
language plpgsql
security definer
set search_path to 'pg_catalog'
as $function$
declare
  deleted_count integer;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  if not private.is_livora_account_active() then
    raise exception 'LIVORA account is inactive';
  end if;

  delete from public.follow_requests
   where requester_id = auth.uid()
     and target_id = p_target_id
     and status = 'pending';

  get diagnostics deleted_count = row_count;
  return deleted_count > 0;
end;
$function$;

revoke all on function public.cancel_own_follow_request(uuid) from public;
grant execute on function public.cancel_own_follow_request(uuid) to authenticated;
