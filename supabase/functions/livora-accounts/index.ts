import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://livora-6kb.pages.dev",
  "https://livora9535.pinet.com",
  "https://livora0356.pinet.com",
  "https://feature-comment-gifts-testnet.livora-6kb.pages.dev",
  "https://c3e55fec.livora-6kb.pages.dev",
]);

function cors(origin: string | null) {
  const h: Record<string, string> = {
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
  };
  if (origin && allowedOrigins.has(origin)) h["Access-Control-Allow-Origin"] = origin;
  return h;
}

function reply(status: number, body: Record<string, unknown>, origin: string | null) {
  return new Response(JSON.stringify(body), { status, headers: cors(origin) });
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) });
  if (req.method !== "POST") return reply(405, { error: "Method not allowed." }, origin);
  if (origin && !allowedOrigins.has(origin)) return reply(403, { error: "Origin not allowed." }, origin);

  let createdAuthUserId: string | null = null;

  try {
    const authHeader = req.headers.get("authorization") ?? "";
    const accessToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
    if (!accessToken || accessToken.length > 8192) {
      return reply(401, { error: "A valid LIVORA session is required." }, origin);
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body.action !== "string") {
      return reply(400, { error: "A valid action is required." }, origin);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceRoleKey) {
      return reply(500, { error: "Server authentication is not configured." }, origin);
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Validate the caller's JWT with Supabase; never trust a client-supplied user ID.
    const { data: authData, error: authError } = await admin.auth.getUser(accessToken);
    if (authError || !authData.user) return reply(401, { error: "LIVORA session is invalid." }, origin);
    const caller = authData.user;

    // Resolve the verified owner. The primary account manages linked accounts;
    // an active child may only request a session for another child of that owner.
    const { data: primaryOwner, error: ownerError } = await admin
      .from("account_owners")
      .select("id, pi_uid, primary_auth_user_id")
      .eq("primary_auth_user_id", caller.id)
      .maybeSingle();

    if (ownerError) {
      console.error("Owner lookup failed:", ownerError.message);
      return reply(503, { error: "Multi-account setup is not available yet." }, origin);
    }

    let owner = primaryOwner;
    if (!owner && body.action === "session") {
      const { data: callerAccount, error: callerAccountError } = await admin
        .from("livora_accounts")
        .select("owner_id, account_type, status")
        .eq("auth_user_id", caller.id)
        .maybeSingle();
      if (callerAccountError) {
        console.error("Caller account lookup failed:", callerAccountError.message);
        return reply(503, { error: "Could not verify the current account." }, origin);
      }
      if (callerAccount?.account_type === "sub" && callerAccount.status === "active") {
        const { data: childOwner, error: childOwnerError } = await admin
          .from("account_owners")
          .select("id, pi_uid, primary_auth_user_id")
          .eq("id", callerAccount.owner_id)
          .maybeSingle();
        if (childOwnerError) {
          console.error("Child owner lookup failed:", childOwnerError.message);
          return reply(503, { error: "Could not verify the linked account owner." }, origin);
        }
        owner = childOwner;
      }
    }

    if (!owner) return reply(403, { error: "Only the primary account can manage linked accounts." }, origin);

    // Every session change is tied to an active primary account and has no
    // pending deletion request, regardless of whether the caller is primary or child.
    const { data: primaryAccount, error: primaryAccountError } = await admin
      .from("livora_accounts")
      .select("id, status")
      .eq("owner_id", owner.id)
      .eq("account_type", "primary")
      .maybeSingle();
    if (primaryAccountError) {
      console.error("Primary account status lookup failed:", primaryAccountError.message);
      return reply(503, { error: "Could not verify the primary account status." }, origin);
    }
    if (!primaryAccount || primaryAccount.status !== "active") {
      return reply(403, { error: "The primary LIVORA account is not active." }, origin);
    }

    const { data: deletionRequest, error: deletionError } = await admin
      .from("account_deletion_requests")
      .select("user_id")
      .eq("user_id", owner.primary_auth_user_id)
      .eq("status", "pending")
      .maybeSingle();
    if (deletionError) {
      console.error("Primary deletion status lookup failed:", deletionError.message);
      return reply(503, { error: "Could not verify the primary account status." }, origin);
    }
    if (deletionRequest) {
      return reply(403, { error: "Cancel the pending account deletion before managing linked accounts." }, origin);
    }

    if (body.action === "username_available") {
      const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
      if (!/^[a-z0-9_]{3,24}$/.test(username)) return reply(400, { error: "Username must be 3–24 characters using letters, numbers or underscores." }, origin);
      const { data: existing, error: usernameError } = await admin.from("profiles").select("id").eq("username", username).limit(1).maybeSingle();
      if (usernameError) {
        console.error("Username availability lookup failed:", usernameError.message);
        return reply(503, { error: "Could not check username availability." }, origin);
      }
      return reply(200, { available: !existing }, origin);
    }

    if (body.action === "list") {
      const { data, error } = await admin
        .from("livora_accounts")
        .select("id, auth_user_id, account_type, status, created_at, profiles:profile_id(username, display_name, avatar_url)")
        .eq("owner_id", owner.id)
        .order("created_at", { ascending: true });
      if (error) {
        console.error("Account list failed:", error.message);
        return reply(500, { error: "Could not load linked accounts." }, origin);
      }
      return reply(200, { accounts: data ?? [] }, origin);
    }

    if (body.action === "session") {
      const targetUserId = typeof body.userId === "string" ? body.userId : "";
      if (!targetUserId) return reply(400, { error: "Account user ID is required." }, origin);
      const { data: target, error: targetError } = await admin
        .from("livora_accounts")
        .select("id, auth_user_id, account_type, status")
        .eq("owner_id", owner.id)
        .eq("auth_user_id", targetUserId)
        .maybeSingle();
      if (targetError) {
        console.error("Linked account lookup failed:", targetError.message);
        return reply(503, { error: "Could not verify the linked account." }, origin);
      }
      if (!target || target.account_type !== "sub" || target.status !== "active") {
        return reply(404, { error: "This linked account is unavailable." }, origin);
      }
      const { data: targetAuth, error: targetAuthError } = await admin.auth.admin.getUserById(target.auth_user_id);
      const email = targetAuth.user?.email;
      if (targetAuthError || !email || targetAuth.user?.banned_until && new Date(targetAuth.user.banned_until).getTime() > Date.now()) {
        return reply(403, { error: "This linked account cannot sign in." }, origin);
      }
      const { data: link, error: linkError } = await admin.auth.admin.generateLink({ type: "magiclink", email });
      if (linkError || !link.properties?.hashed_token) {
        console.error("Linked account session generation failed:", linkError?.message);
        return reply(500, { error: "Could not start the linked account session." }, origin);
      }
      return reply(200, { tokenHash: link.properties.hashed_token, userId: target.auth_user_id }, origin);
    }

    if (body.action === "create") {
      if (typeof body.piAccessToken !== "string" || body.piAccessToken.length < 20 || body.piAccessToken.length > 4096) {
        return reply(400, { error: "Pi verification is required to create an account." }, origin);
      }
      const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
      const displayName = typeof body.displayName === "string" ? body.displayName.trim() : username;
      const bio = typeof body.bio === "string" ? body.bio.trim() : "";
      const isPrivate = body.isPrivate === true;
      if (!/^[a-z0-9_]{3,24}$/.test(username) || displayName.length < 1 || displayName.length > 40 || bio.length > 160) {
        return reply(400, { error: "Choose a username (3–24 letters, numbers or underscores) and display name (1–40 characters)." }, origin);
      }

      // Re-verify Pi ownership on the server and bind it to this authenticated primary user.
      const piResponse = await fetch("https://api.minepi.com/v2/me", {
        headers: { Authorization: `Bearer ${body.piAccessToken}` },
      });
      if (!piResponse.ok) return reply(401, { error: "Pi could not verify this owner. Please sign in again." }, origin);
      const piUser = await piResponse.json();
      if (typeof piUser?.uid !== "string" || piUser.uid !== owner.pi_uid) {
        return reply(403, { error: "This Pi identity does not own the active primary account." }, origin);
      }

      const childId = crypto.randomUUID();
      const email = `sub-${childId}@accounts.livora.app`;
      const { data: created, error: createError } = await admin.auth.admin.createUser({
        email,
        password: `${crypto.randomUUID()}Aa9!`,
        email_confirm: true,
        user_metadata: { provider: "livora", account_type: "sub", display_name: displayName },
        app_metadata: { provider: "livora", livora_owner_id: owner.id, livora_account_type: "sub" },
      });
      if (createError || !created.user) {
        console.error("Child auth creation failed:", createError?.message);
        return reply(500, { error: "Could not create the linked account." }, origin);
      }
      createdAuthUserId = created.user.id;

      const { error: profileError } = await admin.from("profiles").insert({
        id: created.user.id,
        username,
        display_name: displayName,
        bio,
        is_private: isPrivate,
      });
      if (profileError) {
        await admin.auth.admin.deleteUser(created.user.id);
        createdAuthUserId = null;
        if (profileError.code === "23505") return reply(409, { error: "That username is already taken." }, origin);
        console.error("Child profile creation failed:", profileError.message);
        return reply(500, { error: "Could not create the linked profile." }, origin);
      }

      const { data: account, error: accountError } = await admin.from("livora_accounts").insert({
        owner_id: owner.id,
        auth_user_id: created.user.id,
        profile_id: created.user.id,
        account_type: "sub",
        status: "active",
      }).select("id").single();

      if (accountError || !account) {
        await admin.from("profiles").delete().eq("id", created.user.id);
        await admin.auth.admin.deleteUser(created.user.id);
        createdAuthUserId = null;
        if (accountError?.message?.includes("at most five")) {
          return reply(409, { error: "You have reached the limit of five LIVORA accounts." }, origin);
        }
        console.error("Child account registration failed:", accountError?.message);
        return reply(500, { error: "Could not register the linked account." }, origin);
      }

      const { data: link, error: linkError } = await admin.auth.admin.generateLink({
        type: "magiclink",
        email,
      });
      if (linkError || !link.properties?.hashed_token) {
        await admin.from("livora_accounts").delete().eq("id", account.id);
        await admin.from("profiles").delete().eq("id", created.user.id);
        await admin.auth.admin.deleteUser(created.user.id);
        createdAuthUserId = null;
        console.error("Child session link generation failed:", linkError?.message);
        return reply(500, { error: "The account was created but its secure session could not be prepared. Please retry." }, origin);
      }

      createdAuthUserId = null;
      return reply(201, {
        accountId: account.id,
        tokenHash: link.properties.hashed_token,
        user: { id: created.user.id, username, displayName },
      }, origin);
    }

    if (body.action === "revoke") {
      const accountUserId = typeof body.accountId === "string" ? body.accountId : "";
      if (!accountUserId) return reply(400, { error: "Account user ID is required." }, origin);
      const { data: target, error: targetError } = await admin
        .from("livora_accounts")
        .select("id, auth_user_id, account_type")
        .eq("id", accountUserId)
        .eq("owner_id", owner.id)
        .maybeSingle();
      if (targetError || !target) return reply(404, { error: "Linked account was not found." }, origin);
      if (target.account_type !== "sub") return reply(403, { error: "The primary account cannot be revoked here." }, origin);

      const { error: revokeError } = await admin
        .from("livora_accounts")
        .update({ status: "revoked" })
        .eq("id", target.id);
      if (revokeError) {
        console.error("Account revoke failed:", revokeError.message);
        return reply(500, { error: "Could not revoke the linked account." }, origin);
      }

      // Block future refresh/login and revoke refresh sessions. Existing access JWTs
      // remain valid until expiry, so clients must also enforce account status on use.
      const { error: banError } = await admin.auth.admin.updateUserById(target.auth_user_id, { ban_duration: "876000h" });
      if (banError) {
        await admin.from("livora_accounts").update({ status: "active" }).eq("id", target.id);
        console.error("Account disable failed:", banError.message);
        return reply(500, { error: "Could not disable the linked account." }, origin);
      }
      return reply(200, { revoked: true, accessTokenExpiryRequired: true }, origin);
    }

    return reply(400, { error: "Unsupported action." }, origin);
  } catch (error) {
    if (createdAuthUserId) {
      try {
        const supabaseUrl = Deno.env.get("SUPABASE_URL");
        const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
        if (supabaseUrl && serviceRoleKey) {
          const admin = createClient(supabaseUrl, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false } });
          await admin.auth.admin.deleteUser(createdAuthUserId);
        }
      } catch {
        // Do not leak internal details or credentials to the client.
      }
    }
    console.error("LIVORA account management error:", error);
    return reply(500, { error: "Unexpected error while managing linked accounts." }, origin);
  }
});
