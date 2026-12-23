import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

Deno.serve(async (request: Request) => {
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
  try {
    const payload = await request.json().catch(() => null);
    if (!payload || typeof payload !== "object") return new Response("Invalid request", { status: 400 });

    const action = typeof payload.action === "string" ? payload.action : "";
    const path = typeof payload.path === "string" ? payload.path : "";
    const token = typeof payload.token === "string" ? payload.token : "";
    const protocol = typeof payload.protocol === "string" ? payload.protocol : "";

    // MediaMTX calls this endpoint for each protected action. Empty credentials
    // and every unsupported protocol/action are denied by default.
    if (!["publish", "read", "playback"].includes(action) || protocol !== "webrtc" ||
        !uuidPattern.test(path) || !token || token.length > 8192) {
      return new Response("Forbidden", { status: 403 });
    }

    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const publicKey = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
    if (!url || !serviceKey || !publicKey) {
      console.error("MediaMTX auth environment is incomplete.");
      return new Response("Authorization unavailable", { status: 503 });
    }

    const admin = createClient(url, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: auth, error: authError } = await admin.auth.getUser(token);
    if (authError || !auth.user) return new Response("Invalid session", { status: 403 });

    // Query as the actual user: active-account checks and table RLS are retained.
    const userClient = createClient(url, publicKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: stream, error } = await userClient
      .from("live_streams")
      .select("id,host_id,status")
      .eq("id", path)
      .maybeSingle();

    if (error) {
      console.error("MediaMTX stream authorization query failed:", error.message);
      return new Response("Authorization unavailable", { status: 503 });
    }
    if (!stream) return new Response("Stream not found", { status: 403 });

    if (action === "publish") {
      // The owner must be able to connect while the row is still preparing.
      // Only the trusted media lifecycle integration may promote it to live.
      if (stream.host_id !== auth.user.id) {
        return new Response("Only the stream owner can publish", { status: 403 });
      }
      if (stream.status !== "preparing" && stream.status !== "live") {
        return new Response("Stream is not accepting publishers", { status: 403 });
      }
    } else if (stream.status !== "live") {
      // Viewers must never read a preparing, ended, or failed stream.
      return new Response("Stream is not available", { status: 403 });
    }

    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("MediaMTX authorization error:", error);
    return new Response("Authorization failed", { status: 500 });
  }
});
