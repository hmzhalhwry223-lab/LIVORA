# Multi-account ownership migration review

Status: development-branch draft only. This migration has NOT been applied to Supabase and has NOT been tested against a disposable database.

Migration:
- `supabase/migrations/20261219090000_add_livora_multi_account_ownership.sql`

## What it changes when deliberately applied

- Adds `account_owners`, keyed by the verified server-side Pi UID and the existing primary Supabase Auth user.
- Adds `livora_accounts`, preserving the invariant `auth_user_id = profile_id`.
- Backfills one primary social account for each existing Auth user, using only `auth.users.raw_app_meta_data.pi_uid`.
- Aborts rather than guessing if a Pi UID is missing, duplicated, or has no matching profile.
- Enforces at most five non-revoked accounts per owner with a transaction-scoped advisory lock.
- Enables RLS and grants table access only to `service_role`; no browser-role policies are created.

## Required validation before any deployment

1. Apply only to a disposable Supabase project restored from a recent schema/data snapshot.
2. Confirm the backfill creates exactly one owner and one primary account for each eligible existing Pi identity.
3. Confirm no `profiles`, posts, comments, likes, stories, messages, conversations, or storage objects are changed.
4. Verify missing, duplicate, and blank `pi_uid` metadata causes the migration transaction to abort without partial objects or rows.
5. Insert five non-revoked accounts for one owner; verify the seventh insert fails.
6. Run concurrent provisioning attempts around the five-account boundary; verify the final count never exceeds six.
7. Revoke an account and verify a replacement can be created; verify suspended accounts still count toward the limit.
8. Verify one primary account per owner and that a sub-account cannot reuse the primary Auth identity.
9. Verify anon/authenticated cannot select, insert, update, or delete either ownership table.
10. Verify service-role provisioning can create, list, suspend, and revoke accounts without allowing client-supplied Pi UID or owner IDs.
11. Review every SECURITY DEFINER function, admin role mapping, account deletion flow, Storage path, Realtime subscription, and client cache/session cleanup before enabling child-account creation.
12. Test independent login, refresh, logout, and revocation for each child Auth identity.

## Explicitly not included

- No production database change.
- No Edge Function deployment or provisioning endpoint.
- No child-account creation UI or account-switch implementation.
- No RLS rewrite of existing social tables.
- No PR merge or Cloudflare Pages deployment.

The migration is only the ownership foundation. It does not by itself make the existing account switcher a complete multi-social-account feature.
