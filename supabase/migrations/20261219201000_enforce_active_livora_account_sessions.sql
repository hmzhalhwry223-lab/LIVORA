-- Enforce active LIVORA social-account sessions after the ownership
-- foundation tables have been installed.
-- RELEASE CANDIDATE DRAFT. Includes a primary-owner deletion guard; apply only after the complete release checklist passes.

begin;

create or replace function private.is_livora_account_active()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog
as $function$
  select
    auth.uid() is not null
    and exists (
      select 1
      from public.livora_accounts current_account
      join public.account_owners owner
        on owner.id = current_account.owner_id
      join public.livora_accounts primary_account
        on primary_account.owner_id = owner.id
       and primary_account.account_type = 'primary'
       and primary_account.auth_user_id = owner.primary_auth_user_id
       and primary_account.profile_id = owner.primary_auth_user_id
       and primary_account.status = 'active'
      where current_account.auth_user_id = auth.uid()
        and current_account.profile_id = auth.uid()
        and current_account.status = 'active'
        and not exists (
          select 1
          from public.account_deletion_requests deletion_request
          where deletion_request.user_id in (auth.uid(), owner.primary_auth_user_id)
            and deletion_request.status = 'pending'
        )
    );
$function$;

-- Preserve the existing authenticated-call contract while keeping the helper
-- unavailable to anonymous and PUBLIC roles.
revoke all on function private.is_livora_account_active() from public, anon;
grant execute on function private.is_livora_account_active() to authenticated;

comment on function private.is_livora_account_active() is
  'Returns true only for an active authenticated LIVORA account whose primary owner account is active and which has no pending deletion request.';

commit;
