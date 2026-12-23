import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function constantTimeEqual(left: string, right: string): boolean {
  const a = new TextEncoder().encode(left);
  const b = new TextEncoder().encode(right);
  let diff = a.length ^ b.length;
  const length = Math.max(a.length, b.length);
  for (let i = 0; i < length; i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff === 0;
}

function respond(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

Deno.serve(async (request: Request) => {
  if (request.method !== "POST") return respond(405, { error: "Method not allowed." });

  const expectedSecret = Deno.env.get("LIVORA_MEDIAMTX_WEBHOOK_SECRET") ?? "";
  const authorization = request.headers.get("authorization") ?? "";
  const suppliedSecret = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (expectedSecret.length < 32 || !constantTimeEqual(suppliedSecret, expectedSecret)) {
    return respond(401, { error: "Unauthorized media lifecycle callback." });
  }

  try {
    const raw = await request.text();
    if (raw.length > 2048) return respond(413, { error: "Payload too large." });
    const payload = JSON.parse(raw);
    const event = payload?.event;
    const path = payload?.path;
    if ((event !== "ready" && event !== "not_ready") ||
        typeof path !== "string" || !uuidPattern.test(path)) {
      return respond(400, { error: "Invalid lifecycle event." });
    }

    const url = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !serviceRoleKey) {
      console.error("Media lifecycle environment is incomplete.");
      return respond(503, { error: "Lifecycle service is not configured." });
    }

    const admin = createClient(url, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const now = new Date().toISOString();
    const nextStatus = event === "ready" ? "live" : "ended";
    const update = event === "ready"
      ? { status: "live", started_at: now, updated_at: now }
      : { status: "ended", ended_at: now, updated_at: now };

    const lifecycleUpdate = admin.from("live_streams").update(update).eq("id", path);
    const { data, error } = await (event === "ready"
      ? lifecycleUpdate.eq("status", "preparing")
      : lifecycleUpdate.in("status", ["preparing", "live"]))
      .select("id,status")
      .maybeSingle();

    if (error) {
      console.error("Media lifecycle update failed:", error.message);
      return respond(503, { error: "Could not update stream lifecycle." });
    }
    if (data) return respond(200, { ok: true, streamId: data.id, status: data.status });

    // MediaMTX hooks can be retried; accept duplicate notifications idempotently.
    const { data: existing, error: lookupError } = await admin.from("live_streams")
      .select("id,status")
      .eq("id", path)
      .maybeSingle();
    if (lookupError) {
      console.error("Media lifecycle lookup failed:", lookupError.message);
      return respond(503, { error: "Could not verify stream lifecycle." });
    }
    if (existing?.status === nextStatus) {
      return respond(200, { ok: true, streamId: existing.id, status: existing.status, duplicate: true });
    }
    return respond(409, { error: "Stream is not in the expected lifecycle state." });
  } catch (error) {
    console.error("Media lifecycle callback error:", error);
    return respond(400, { error: "Invalid lifecycle payload." });
  }
});
