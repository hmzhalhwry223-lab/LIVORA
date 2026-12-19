# LIVORA Multi-Account Architecture (Design Only)

Status: proposal committed to the development branch; no database migration or production change is included.

## Goal

One verified Pi identity owns one primary LIVORA social account and up to five additional LIVORA social accounts. Each social account has its own profile, username, posts, stories, follows, privacy settings, notifications, and chat identity.

## Selected architecture

Use a verified owner record plus separate Supabase Auth identities for social accounts.

- `account_owners`
  - `id uuid primary key`
  - `pi_uid text not null unique` (written only by trusted server code after validating the Pi access token against Pi's `/v2/me` endpoint)
  - `primary_auth_user_id uuid not null unique references auth.users(id)`
  - `created_at timestamptz not null default now()`
- `livora_accounts`
  - `id uuid primary key`
  - `owner_id uuid not null references account_owners(id)`
  - `auth_user_id uuid not null unique references auth.users(id)`
  - `profile_id uuid not null unique references profiles(id)`
  - `account_type text not null check (account_type in ('primary','sub'))`
  - `status text not null default 'active'`
  - `created_at timestamptz not null default now()`
  - Enforce at most one primary and at most six total accounts per owner with a database trigger/transactional RPC, not a client-side count.
- Existing primary Supabase Auth user and `profiles.id` remain in place. The first migration only registers that identity as the owner's primary account; it does not recreate or rewrite social content.

## Identity and authorization

- Pi authentication remains the ownership proof. The browser must never be trusted to submit an arbitrary `pi_uid`, `owner_id`, or `auth_user_id` as proof of ownership.
- The Edge Function validates the Pi access token server-side, resolves the existing primary user by the verified Pi identity, and performs owner/account creation using server-only credentials.
- Each social account uses a distinct Supabase Auth user so existing `auth.uid()`-based RLS semantics can continue to represent a social identity.
- Account switching activates the selected social account's Supabase session. A client-side account list is only a display/cache; server-side ownership rows are authoritative.
- Do not store Pi access tokens, wallet passphrases, or recovery phrases as account credentials.
- Do not assume a service-role-created Auth user can be safely logged in through an invented mechanism. Before implementation, verify the supported Supabase Auth session issuance flow for secondary identities and verify Pi ecosystem requirements. If no supported secure flow exists, stop and revise the design rather than minting custom JWTs or weakening RLS.

## Data relationship plan

Social identity columns must consistently point to `profiles.id` for user-facing actors. The current schema is mixed: some actor columns reference `auth.users`, while others reference `profiles`, and several have no declared FK. A complete migration inventory is required before any constraint changes.

Tables/columns to audit and migrate to profile identity where they represent a social actor:

- Content: `posts.user_id`, `comments.user_id`, `stories.user_id`
- Reactions/saves: `post_likes.user_id`, `comment_likes.user_id`, `bookmarks.user_id`, `post_reposts.user_id`, `post_shares.user_id`
- Social graph: `user_follows.follower_id/following_id`, `user_blocks.blocker_id/blocked_user_id`, `user_privacy_settings.user_id`
- Stories: `story_views.viewer_id`, `story_reactions.actor_id`
- Chat: `conversations.participant_1/participant_2`, `messages.sender_id`, `notifications.user_id/actor_id`, chat hidden/settings/reaction actor IDs
- Groups: `chat_groups.created_by`, `chat_group_members.user_id/added_by`, `chat_group_messages.sender_id/pinned_by`, group reaction actor IDs
- Rooms and administration: `voice_rooms.host_id`, `app_admins.user_id`, `account_deletion_requests.user_id`, `user_reports.reported_user_id`

Keep content foreign keys (post_id, story_id, conversation_id, message_id, group_id, etc.) pointing to their content tables. Do not change IDs of existing posts, stories, messages, or conversations.

Some tables already reference `profiles.id`; some reference `auth.users.id`; some lack FKs. Every table's RLS policy, trigger, RPC, storage path rule, and client query must be audited before changing actor IDs. In particular, `auth.uid()` comparisons must be adapted deliberately where the actor column becomes a profile ID.

## Migration sequence (not yet executed)

1. Create a backup and capture row counts; build a complete column/FK/RLS/function/trigger/storage inventory.
2. Add owner/account tables and indexes only; backfill one owner and one primary account for each existing verified Pi user. Validate one-to-one mapping and row counts.
3. Build a server-only account provisioning flow and test Supabase session issuance in an isolated development environment.
4. Add nullable profile-identity columns or compatibility views where needed; dual-read/dual-write only where transactionally safe.
5. Migrate one domain at a time (profile/content, social graph, stories, chat, groups, notifications, moderation/admin); update RLS and storage authorization alongside each domain.
6. Verify data parity, isolation between sibling accounts, account deletion semantics, and session revocation.
7. Only after all tests and Pi policy checks pass, schedule production migration with rollback plan.

## Explicit non-goals for the first phase

- No production schema changes.
- No deletion or rewriting of current user data.
- No changes to `main` or merge of the existing draft PR.
- No custom authentication JWTs, shared passwords, or client-controlled ownership.
- No claim that the Pi policy or Supabase secondary-session flow is approved until verified against current official documentation.
