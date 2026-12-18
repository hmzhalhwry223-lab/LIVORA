# Multi-account SECURITY DEFINER audit

**Status:** Read-only production inspection; findings only. No production SQL was changed.
**Branch:** `feature/multi-account-sessions`

## Scope

Inspected every SECURITY DEFINER routine in `public` and `private`, its configured search_path, and whether `authenticated`, `anon`, and `service_role` can execute it. This is an initial review, not a complete proof of safety.

## Critical compatibility finding

The active production definition of `private.is_livora_account_active()` still checks only pending account-deletion requests. The multi-account migration that extends it is only a branch draft and has not been applied. Therefore the newer account-status guard is not active in production.

## RPCs callable by authenticated users that need explicit active-account checks

The following SECURITY DEFINER routines are callable by authenticated users and do not currently call `private.is_livora_account_active()` in their inspected definitions:

- `add_chat_group_members(uuid, uuid[])`
- `create_chat_group(text, text)`
- `delete_chat_conversation_for_everyone(uuid)`
- `delete_chat_group(uuid)`
- `delete_chat_group_message(uuid)`
- `get_chat_group_block_conflicts(uuid, uuid)`
- `has_reacted_to_story(uuid)`
- `leave_chat_group(uuid)`
- `manage_chat_group_member(uuid, uuid, text)`
- `notify_story_reaction(uuid)`
- `record_story_view(uuid)`
- `set_chat_group_message_pin(uuid, boolean)`
- `update_chat_group_details(uuid, text, text)`

Some of these have appropriate membership/ownership checks, but SECURITY DEFINER bypasses ordinary table RLS for the function owner. They still need a consistent active-session check before they are safe for account revocation.

Already checking the shared helper in the inspected definition:
- `create_collaborative_post(text, uuid)`
- `delete_livora_comment(uuid)`
- `delete_livora_post(uuid)`
- `respond_to_post_collaboration(uuid, boolean)`
- `toggle_livora_comment_pin(uuid)`

Trigger-only routines and internal maintenance routines were not treated as user-facing RPCs. Their trigger context and execution grants must be preserved during any later hardening.

## Additional authorization concern

`public.chat_group_member_role(uuid, uuid)` is executable by authenticated users and accepts a caller-supplied user UUID. It returns only a role, but should be reviewed to determine whether callers need to query roles for arbitrary users or whether it should be restricted to the current user / trusted internal callers. Do not change it until call sites and policy dependencies are mapped.

## Storage

The storage object policies include the existing restrictive `Block pending deletion accounts` policy for authenticated users. The bucket-specific policies also scope upload/delete paths to `auth.uid()`; chat reads check conversation participation; post-media reads use `private.can_view_user_content`. Public music reads are intentionally public. These policies still depend on the active-session helper being upgraded before they can block revoked sub-account JWTs.

## Required implementation order

1. Apply and test the ownership foundation migration in a disposable Supabase project.
2. Apply and test the active-session helper migration there.
3. Add `if auth.uid() is null or not private.is_livora_account_active() then raise exception 'Active LIVORA account required'; end if;` to each user-facing SECURITY DEFINER RPC above, preserving every existing membership, role, ownership, and argument check.
4. Review `chat_group_member_role` call sites and privileges before changing its signature or grants.
5. Re-run this inventory and verify that all user-facing SECURITY DEFINER routines either enforce active identity or are deliberately restricted to trusted server/trigger execution.
6. Test with primary + child accounts, including revoked child with a still-unexpired access JWT.

## Explicitly not done

- No SQL migration was applied to production.
- No Edge Function or Cloudflare Pages deployment.
- No function grants, existing RPC definitions, triggers, or data were changed.
- This report does not certify the system as ready for production.
