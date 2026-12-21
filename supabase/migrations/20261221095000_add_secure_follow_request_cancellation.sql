create or replace function public.cancel_own_follow_request(p_target_id uuid)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog
as $function$
declare
  deleted_count integer;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  delete from public.follow_requests
   where requester_id = auth.uid()
     and target_id = p_target_id
     and status = 'pending';

  get diagnostics deleted_count = row_count;
  return deleted_count > 0;
end;
$function$;

revoke all on function public.cancel_own_follow_request(uuid) from public, anon;
grant execute on function public.cancel_own_follow_request(uuid) to authenticated;
