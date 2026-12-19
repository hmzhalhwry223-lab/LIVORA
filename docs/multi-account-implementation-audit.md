# LIVORA Multi-Account Implementation Audit

Status: read-only production audit; no schema, data, function, or deployment changes were made.

Branch reviewed: `feature/multi-account-sessions`
Supabase project reviewed: `kjisrmzulifukhglftnr`

## Verified Supabase Auth session flow

The existing primary sign-in already uses the documented Supabase pattern:
1. Edge Function validates the Pi access token with Pi `/v2/me`.
2. Server uses the service-role Admin API to create/find the matching Auth identity.
3. Server calls `auth.admin.generateLink({ type: 'magiclink', email })`.
4. Client calls `auth.verifyOtp({ token_hash, type: 'magiclink' })` using the account-specific Supabase client.

This is a supported Supabase one-time-link verification flow. A secondary account can use a separate Auth user and its own token hash/session, provided the server authorizes provisioning against a previously verified owner. Do not return service-role credentials or mint custom JWTs.

## Critical implementation gap

The current `src/lib/supabase.ts` and account dropdown treat Pi UIDs as the account identity and create one storage key per Pi UID. `App.tsx` invokes `Pi.authenticate()` for adding an account. This supports multiple Pi identities, not one Pi owner with up to six independent LIVORA social profiles.

The existing `pi-auth` endpoint always resolves the deterministic primary Pi identity. It does not provision a secondary Auth identity, verify server-side ownership records, enforce the five-account cap, or authorize a requested secondary account.

## Database inventory (read-only)

- 34 public base tables were present in the schema inventory.
- RLS policies were inventoried for all public tables; policy predicates frequently compare actor columns directly with `auth.uid()`.
- Application triggers inventoried include group-owner membership, activity notifications, follow-request synchronization/identity protection, chat-message edit guard, repost/share counters, and report-target validation.
- Application functions include security-definer RPCs for group creation/membership, collaborative posts, notifications, account-active checks, content visibility, pinning, report validation, and other workflows. Their authorization assumptions must be re-reviewed for owner-vs-social-account semantics.
- Four storage buckets were present: private `livora-chat-media`, public `livora-music`, private `livora-post-media`, and public `livora-profile-media`.
- Storage policies scope user-owned paths to the first folder matching `auth.uid()`; chat policies also use conversation participants; post-media reads use the content-visibility function.
- The production data must not be rewritten as part of this audit.

## Important identity relationships observed

Some social actor columns have explicit foreign keys to `profiles.id`, including:
- `chat_group_members.user_id/added_by`
- `chat_group_message_reactions.user_id`
- `chat_group_messages.sender_id/pinned_by`
- `chat_groups.created_by`
- `chat_message_reactions.user_id`
- `post_shares.user_id`
- `story_views.viewer_id`
- `voice_rooms.host_id`

Many other actor columns are UUIDs but do not have a declared FK in the returned FK inventory, including common columns in posts, comments, likes, stories, follows, blocks, conversations, messages, notifications, and deletion/admin records. Existing application logic assumes these UUIDs identify the same social user represented by `auth.uid()` and/or `profiles.id`.

The selected architecture must preserve the invariant that each social account's Auth user ID equals its profile ID unless every affected query, RPC, policy, trigger, and FK is deliberately migrated together. A secondary Auth user must therefore receive its own matching profile row.

## Security-sensitive findings to address before implementation

1. **Owner authorization:** only the Edge Function may map a verified Pi UID to an owner. Never accept a browser-supplied owner ID or Pi UID as proof.
2. **Provisioning endpoint:** require a fresh, valid Pi access token for create-account actions; look up the owner by verified Pi UID; ensure the authenticated/primary identity is the owner; create the child Auth identity and profile transactionally/idempotently; enforce a maximum of five accounts server-side under concurrency.
3. **Account switch:** select a server-listed account belonging to the verified owner; do not trust localStorage account metadata. Confirm its Supabase session belongs to the selected account before switching.
4. **Session lifecycle:** define child-account revocation, owner recovery, logout-all, pending-deletion behavior, and refresh-token cleanup. Do not treat a client-side list as authorization.
5. **Admin privileges:** review `app_admins` and every security-definer RPC so a child account does not inherit owner privileges accidentally.
6. **Account deletion:** define whether deleting the primary owner disables/deletes all children, and whether a child can be deleted independently. Existing pending-deletion restrictions currently key off `auth.uid()`.
7. **Storage:** preserve per-account folder ownership. New uploads must use the active social account UUID as the first path segment. Audit any paths or signed URLs cached across account switches.
8. **Realtime and client caches:** clear subscriptions and user-scoped caches when switching; prevent previous account data from flashing in the next account's UI.
9. **Username uniqueness:** define a collision-safe sub-account username flow; do not copy the Pi username into every child profile.
10. **Pi policy:** validate current Pi platform requirements for the exact proposed multi-profile behavior before release. Never request or store a wallet passphrase or recovery phrase.

## Recommended safe rollout

Phase A — implementation in development only:
- Add owner/account tables through a reviewed migration file, not directly in production.
- Backfill existing primary Auth/profile identities without changing existing content IDs.
- Implement server-only create/list/revoke child-account operations.
- Use a transactional database function or equivalent serialized server transaction to enforce one primary and five total accounts.
- Add isolated test fixtures for one owner, one primary, and multiple child accounts.

Phase B — isolation and regression tests:
- Cross-account read/write denial for profiles, posts, follows, blocks, stories, DMs, group chats, notifications, reports, and admin RPCs.
- Confirm each account can read/write only its own actor records and permitted public/follower content.
- Verify Storage upload/read/delete isolation for all buckets.
- Verify account switching clears Realtime subscriptions and cached data.
- Verify owner and child deletion/revocation behavior and account-cap concurrency.
- Compare production row counts before/after a future migration rehearsal.

Phase C — release:
- Only after successful isolated tests, Pi policy review, backup, rollback rehearsal, and explicit approval.
- No production migration, Edge Function deployment, or PR merge is authorized by this audit.

## Current conclusion

The documented Supabase magic-link token-hash flow is a viable building block for separate child Auth sessions. The feature is not ready to implement directly against production because the current client account model is Pi-UID-based and authorization is spread across RLS, storage, RPCs, triggers, and client-side caches. The next safe engineering increment is a development-only owner/account schema plus an isolated provisioning/session test harness; no existing social data should be migrated until that harness proves isolation.
