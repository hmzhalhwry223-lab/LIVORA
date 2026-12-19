# Linked account Edge Function review

Status: source draft only; not deployed.

Source:
- `supabase/functions/livora-accounts/index.ts`

## Actions implemented in the draft

- `list`: resolves the owner from the authenticated primary Auth user and returns that owner's account rows.
- `create`: validates the caller's Supabase JWT, re-verifies the Pi access token with Pi's API, requires the Pi UID to match the owner's server-stored UID, creates a separate Supabase Auth user and profile, registers the sub-account, and returns a Supabase magic-link token hash.
- `revoke`: only allows the primary account to revoke one of its own sub-accounts; marks it revoked and applies a long Auth ban to prevent future login/refresh.

## Security boundary and remaining blockers

1. The function depends on the ownership migration being installed. Until then, `list` and other actions return an unavailable response.
2. Do not deploy until `verify_jwt` is enabled for this function and the caller JWT is verified server-side.
3. A revoked account's already-issued access JWT cannot be invalidated by user ID through the Auth Admin API. It remains usable until its expiry. Before enabling revocation, add active-account checks to every sensitive data path: RLS policies, SECURITY DEFINER RPCs, Storage authorization, Realtime subscriptions, and Edge Functions.
4. The current primary-only management policy is intentional. Child accounts cannot create more accounts or revoke the owner.
5. Child accounts do not receive Pi UID metadata or admin metadata.
6. Provisioning spans Auth Admin and Postgres; cleanup is attempted on failure, but this is a compensating workflow, not a single cross-service transaction. Add reconciliation for orphaned Auth users before production.
7. Username is globally unique in the current profiles table. Creation returns a conflict if the requested username is already taken.
8. The function does not yet change the existing client account switcher. The client must verify the returned magic-link token hash with `verifyOtp({ token_hash, type: "magiclink" })`, then bind the resulting session to the selected account client.
9. Do not return, store, or log Pi access tokens, wallet passphrases, or recovery phrases.

## Required tests

- Primary owner can list only their own accounts.
- A different authenticated primary cannot list, create, or revoke this owner's accounts.
- Wrong Pi UID and invalid Pi token cannot create a sub-account.
- Missing/invalid Supabase JWT is rejected.
- Concurrent creation respects the database's five-account limit.
- Username collision rolls back the new Auth user.
- Auth/profile/account partial failures leave no persistent orphan after reconciliation.
- Child session can refresh and is isolated from every other account session.
- Revoked child cannot refresh; existing JWT access is denied by all account-status enforcement points after that enforcement is implemented.
- Child cannot access account-owner administration or receive admin privileges.

No deployment, database migration, client switcher changes, or production data changes are included.
