import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://livora-6kb.pages.dev",
  "https://feature-pi-testnet-wallet.livora-6kb.pages.dev",
  "https://feature-comment-gifts-testnet.livora-6kb.pages.dev",
  "https://c3e55fec.livora-6kb.pages.dev",
  "https://livora0356.pinet.com",
]);

function headers(origin: string | null) {
  const h: Record<string, string> = {
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Max-Age": "86400",
    "Cache-Control": "no-store",
    "Content-Type": "application/json",
    "Vary": "Origin",
  };
  if (origin && allowedOrigins.has(origin)) h["Access-Control-Allow-Origin"] = origin;
  return h;
}
function reply(status: number, body: Record<string, unknown>, origin: string | null) {
  return new Response(JSON.stringify(body), { status, headers: headers(origin) });
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: headers(origin) });
  if (req.method !== "POST") return reply(405, { error: "Method not allowed." }, origin);
  if (origin && !allowedOrigins.has(origin)) return reply(403, { error: "Origin not allowed." }, origin);
  try {
    const authorization = req.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer ")) return reply(401, { error: "Please sign in again." }, origin);
    const url = Deno.env.get("SUPABASE_URL");
    const anon = Deno.env.get("SUPABASE_ANON_KEY");
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anon || !service) return reply(500, { error: "Server configuration is incomplete." }, origin);

    const userClient = createClient(url, anon, {
      global: { headers: { Authorization: authorization } },
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) return reply(401, { error: "Your session is invalid." }, origin);
    const admin = createClient(url, service, { auth: { autoRefreshToken: false, persistSession: false } });
    const body = await req.json().catch(() => ({}));
    const action = body?.action;
    const piUid = user.app_metadata?.pi_uid;

    // Child social accounts do not own the primary Pi identity and cannot
    // request deletion of the owner's account. They may still check status
    // during normal app session initialization.
    if (typeof piUid !== "string" || !piUid.trim()) {
      const { data: child, error: childError } = await admin.from("livora_accounts")
        .select("id,owner_id,account_type,status")
        .eq("auth_user_id", user.id)
        .maybeSingle();
      if (childError) throw childError;
      if (!child || child.account_type !== "sub" || child.status !== "active") {
        return reply(403, { error: "This LIVORA account is not active." }, origin);
      }
      const { data: owner, error: ownerError } = await admin.from("account_owners")
        .select("primary_auth_user_id")
        .eq("id", child.owner_id)
        .maybeSingle();
      if (ownerError) throw ownerError;
      if (!owner) return reply(403, { error: "The primary LIVORA account is not active." }, origin);
      const { data: primary, error: primaryError } = await admin.from("livora_accounts")
        .select("id")
        .eq("owner_id", child.owner_id)
        .eq("account_type", "primary")
        .eq("auth_user_id", owner.primary_auth_user_id)
        .eq("status", "active")
        .maybeSingle();
      if (primaryError) throw primaryError;
      if (!primary) return reply(403, { error: "The primary LIVORA account is not active." }, origin);
      if (action === "status") {
        const { data: ownerRequest, error: ownerRequestError } = await admin.from("account_deletion_requests")
          .select("requested_at,scheduled_for,status,canceled_at,processing_started_at")
          .eq("user_id", owner.primary_auth_user_id)
          .eq("status", "pending")
          .maybeSingle();
        if (ownerRequestError) throw ownerRequestError;
        return reply(200, { pending: !!ownerRequest, request: ownerRequest || null, ownerDeletionPending: !!ownerRequest }, origin);
      }
      return reply(403, { error: "Only the primary Pi account can manage account deletion." }, origin);
    }

    if (action === "status") {
      const { data, error } = await admin.from("account_deletion_requests")
        .select("requested_at,scheduled_for,status,canceled_at,processing_started_at")
        .eq("user_id", user.id).eq("status", "pending").maybeSingle();
      if (error) throw error;
      return reply(200, { pending: !!data, request: data || null }, origin);
    }

    if (action === "request") {
      const { data: existing, error: existingError } = await admin.from("account_deletion_requests")
        .select("requested_at,scheduled_for,status")
        .eq("user_id", user.id).eq("status", "pending").maybeSingle();
      if (existingError) throw existingError;
      if (existing) return reply(200, { success: true, alreadyPending: true, request: existing }, origin);

      const now = new Date();
      const { data, error } = await admin.from("account_deletion_requests").upsert({
        user_id: user.id,
        requested_at: now.toISOString(),
        scheduled_for: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        status: "pending",
        canceled_at: null,
        completed_at: null,
        last_error: null,
        processing_started_at: null,
        updated_at: now.toISOString(),
      }, { onConflict: "user_id" }).select("requested_at,scheduled_for,status").single();
      if (error) throw error;
      return reply(200, { success: true, request: data }, origin);
    }

    if (action === "cancel") {
      // Cancellation is allowed only before the worker atomically claims the due request.
      const { data, error } = await admin.from("account_deletion_requests")
        .update({ status: "canceled", canceled_at: new Date().toISOString(), updated_at: new Date().toISOString() })
        .eq("user_id", user.id)
        .eq("status", "pending")
        .is("processing_started_at", null)
        .select("status,canceled_at")
        .maybeSingle();
      if (error) throw error;
      if (!data) {
        return reply(409, { error: "The deletion is already being processed or there is no pending request." }, origin);
      }
      return reply(200, { success: true, canceled: true }, origin);
    }

    return reply(400, { error: "Unsupported action." }, origin);
  } catch (error) {
    console.error("LIVORA deletion request management failed:", error);
    return reply(500, { error: error instanceof Error ? error.message : "Request failed." }, origin);
  }
});