import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://833afe2a.livora-6kb.pages.dev",
  "https://sandbox.minepi.com",
  "https://livora-6kb.pages.dev",
  "https://d724f6f5.livora-6kb.pages.dev",
  "https://feature-multi-account-sessio.livora-6kb.pages.dev",
  "https://8dfe7a0d.livora-6kb.pages.dev",
  "https://livora9535.pinet.com",
  "https://livora-social-lilac.vercel.app",
  "http://localhost:5173",
]);

function headers(origin: string | null) {
  const result: Record<string, string> = {
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
  };
  if (origin && allowedOrigins.has(origin)) result["Access-Control-Allow-Origin"] = origin;
  return result;
}
function reply(status: number, body: Record<string, unknown>, origin: string | null) {
  return new Response(JSON.stringify(body), { status, headers: headers(origin) });
}

async function findUserByEmail(admin: ReturnType<typeof createClient>, email: string) {
  for (let page = 1; page <= 100; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error("Could not verify the existing LIVORA identity.");
    const match = data.users.find((candidate) => candidate.email?.toLowerCase() === email.toLowerCase());
    if (match) return match;
    if (data.users.length < 1000) return null;
  }
  throw new Error("User lookup exceeded the safety limit.");
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: headers(origin) });
  if (req.method !== "POST") return reply(405, { error: "Method not allowed." }, origin);

  try {
    const body = await req.json().catch(() => null);
    const accessToken = body?.accessToken;
    if (typeof accessToken !== "string" || accessToken.length < 20 || accessToken.length > 4096) {
      return reply(400, { error: "A valid Pi access token is required." }, origin);
    }

    const piResponse = await fetch("https://api.minepi.com/v2/me", {
      method: "GET",
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!piResponse.ok) return reply(401, { error: "Pi could not verify this login. Please sign in again." }, origin);

    const piUser = await piResponse.json();
    if (typeof piUser?.uid !== "string" || !piUser.uid.trim() || typeof piUser?.username !== "string") {
      return reply(502, { error: "Pi returned an invalid identity response." }, origin);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceRoleKey) return reply(500, { error: "Server authentication is not configured." }, origin);

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const email = `pi-${piUser.uid.toLowerCase().replace(/[^a-z0-9]/g, "")}@users.livora.app`;

    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email,
      password: `${crypto.randomUUID()}Aa9!`,
      email_confirm: true,
      user_metadata: { provider: "pi", pi_uid: piUser.uid, pi_username: piUser.username },
      app_metadata: { provider: "pi", pi_uid: piUser.uid },
    });

    let verifiedUser = created?.user ?? null;
    if (createError) {
      if (!/already|registered|exists/i.test(createError.message)) {
        console.error("Supabase user creation failed:", createError.message);
        return reply(500, { error: "Could not create the LIVORA account." }, origin);
      }
      try {
        verifiedUser = await findUserByEmail(admin, email);
      } catch (lookupError) {
        console.error("Existing identity lookup failed:", lookupError);
        return reply(500, { error: "Could not safely verify the existing LIVORA account." }, origin);
      }
      if (!verifiedUser) return reply(500, { error: "The existing LIVORA account could not be verified." }, origin);
      if (verifiedUser.app_metadata?.pi_uid !== piUser.uid) {
        console.warn("Pi UID/email normalization collision blocked.");
        return reply(409, { error: "This Pi identity conflicts with an existing account. Contact LIVORA support." }, origin);
      }
    }

    if (!verifiedUser || verifiedUser.app_metadata?.pi_uid !== piUser.uid) {
      return reply(409, { error: "The verified Pi identity does not match this LIVORA account." }, origin);
    }

    const { data: magic, error: magicError } = await admin.auth.admin.generateLink({ type: "magiclink", email });
    if (magicError || !magic.user?.id || !magic.properties?.hashed_token) {
      console.error("Supabase session generation failed:", magicError?.message);
      return reply(500, { error: "Could not create a secure LIVORA session." }, origin);
    }

    const { error: metadataError } = await admin.auth.admin.updateUserById(magic.user.id, {
      user_metadata: { provider: "pi", pi_uid: piUser.uid, pi_username: piUser.username },
      app_metadata: { provider: "pi", pi_uid: piUser.uid },
    });
    if (metadataError) return reply(500, { error: "Could not update the LIVORA account." }, origin);

    const { data: pendingDeletion, error: deletionCheckError } = await admin
      .from("account_deletion_requests")
      .select("status")
      .eq("user_id", magic.user.id)
      .eq("status", "pending")
      .maybeSingle();

    if (deletionCheckError) {
      console.error("Account deletion status check failed:", deletionCheckError.message);
      return reply(500, { error: "Could not verify the account status." }, origin);
    }

    if (!pendingDeletion) {
      const { error: profileError } = await admin.from("profiles").upsert({
        id: magic.user.id,
        username: piUser.username,
        display_name: piUser.username,
        updated_at: new Date().toISOString(),
      }, { onConflict: "id" });
      if (profileError) {
        console.error("Profile upsert failed:", profileError.message);
        return reply(500, { error: "Pi was verified, but the profile could not be saved." }, origin);
      }
    }

    // Idempotently register the verified Pi identity as the primary owner.
    // A retry after a partial failure completes missing rows without changing ownership.
    const { error: ownerInsertError } = await admin
      .from("account_owners")
      .insert({ pi_uid: piUser.uid, primary_auth_user_id: magic.user.id });
    if (ownerInsertError && ownerInsertError.code !== "23505") {
      console.error("Primary owner registration failed:", ownerInsertError.message);
      return reply(500, { error: "Pi was verified, but account ownership could not be initialized." }, origin);
    }

    const { data: owner, error: ownerLookupError } = await admin
      .from("account_owners")
      .select("id, primary_auth_user_id")
      .eq("pi_uid", piUser.uid)
      .maybeSingle();
    if (ownerLookupError || !owner || owner.primary_auth_user_id !== magic.user.id) {
      console.error("Primary owner identity conflict or lookup failure:", ownerLookupError?.message);
      return reply(409, { error: "This Pi identity is already linked to a different primary account." }, origin);
    }

    const { error: primaryAccountInsertError } = await admin
      .from("livora_accounts")
      .insert({
        owner_id: owner.id,
        auth_user_id: magic.user.id,
        profile_id: magic.user.id,
        account_type: "primary",
        status: "active",
      });
    if (primaryAccountInsertError && primaryAccountInsertError.code !== "23505") {
      console.error("Primary account registration failed:", primaryAccountInsertError.message);
      return reply(500, { error: "Pi was verified, but the primary account could not be initialized." }, origin);
    }

    const { data: primaryAccount, error: primaryAccountLookupError } = await admin
      .from("livora_accounts")
      .select("id, owner_id, auth_user_id, profile_id, account_type, status")
      .eq("auth_user_id", magic.user.id)
      .maybeSingle();
    if (
      primaryAccountLookupError ||
      !primaryAccount ||
      primaryAccount.owner_id !== owner.id ||
      primaryAccount.profile_id !== magic.user.id ||
      primaryAccount.account_type !== "primary" ||
      primaryAccount.status !== "active"
    ) {
      console.error("Primary account verification failed:", primaryAccountLookupError?.message);
      return reply(500, { error: "The primary LIVORA account could not be verified." }, origin);
    }

    return reply(200, {
      tokenHash: magic.properties.hashed_token,
      user: { uid: piUser.uid, username: piUser.username },
      deletionPending: !!pendingDeletion,
    }, origin);
  } catch (error) {
    console.error("Pi auth error:", error);
    return reply(500, { error: "Unexpected error while signing in." }, origin);
  }
});