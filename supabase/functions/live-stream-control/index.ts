import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://833afe2a.livora-6kb.pages.dev",
  "https://sandbox.minepi.com",
  "https://livora-6kb.pages.dev",
  "https://feature-multi-account-sessio.livora-6kb.pages.dev",
  "https://8dfe7a0d.livora-6kb.pages.dev",
  "https://livora9535.pinet.com",
  "http://localhost:5173",
]);

function headers(origin: string | null) {
  const result: Record<string, string> = {
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Max-Age": "86400",
    "Cache-Control": "no-store",
    "Content-Type": "application/json",
    "Vary": "Origin",
  };
  if (origin && allowedOrigins.has(origin)) result["Access-Control-Allow-Origin"] = origin;
  return result;
}

function respond(status: number, body: Record<string, unknown>, origin: string | null) {
  return new Response(JSON.stringify(body), { status, headers: headers(origin) });
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("origin");
  if (request.method === "OPTIONS") {
    if (origin && !allowedOrigins.has(origin)) return new Response(null, { status: 403 });
    return new Response("ok", { headers: headers(origin) });
  }
  if (request.method !== "POST") return respond(405, { error: "Method not allowed." }, origin);
  if (origin && !allowedOrigins.has(origin)) return respond(403, { error: "Origin not allowed." }, origin);

  try {
    const authorization = request.headers.get("authorization") ?? "";
    const accessToken = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    if (!accessToken || accessToken.length > 8192) {
      return respond(401, { error: "A valid LIVORA session is required." }, origin);
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body.action !== "string") {
      return respond(400, { error: "A valid action is required." }, origin);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const publicKey = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
    if (!supabaseUrl || !serviceRoleKey || !publicKey) {
      console.error("Live control environment is incomplete.");
      return respond(503, { error: "Live streaming control is not configured." }, origin);
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: authData, error: authError } = await admin.auth.getUser(accessToken);
    if (authError || !authData.user) return respond(401, { error: "LIVORA session is invalid." }, origin);

    // All data operations below use the caller's JWT so database RLS remains in force.
    const userClient = createClient(supabaseUrl, publicKey, {
      global: { headers: { Authorization: `Bearer ${accessToken}` } },
      auth: { autoRefreshToken: false, persistSession: false },
    });

    if (body.action === "list") {
      const { data, error } = await userClient
        .from("live_streams")
        .select("id,host_id,title,description,category,status,viewer_count,started_at")
        .eq("status", "live")
        .order("started_at", { ascending: false })
        .limit(50);
      if (error) {
        console.error("Live stream list failed:", error.message);
        return respond(503, { error: "Could not load live streams." }, origin);
      }
      return respond(200, { streams: data ?? [] }, origin);
    }

    if (body.action === "end") {
      const streamId = typeof body.streamId === "string" ? body.streamId : "";
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(streamId)) {
        return respond(400, { error: "A valid stream ID is required." }, origin);
      }
      const { data, error } = await userClient
        .from("live_streams")
        .update({ status: "ended", ended_at: new Date().toISOString(), updated_at: new Date().toISOString() })
        .eq("id", streamId)
        .eq("status", "live")
        .select("id,status,ended_at")
        .maybeSingle();
      if (error) {
        console.error("Live stream end failed:", error.message);
        return respond(503, { error: "Could not end this live stream." }, origin);
      }
      if (!data) return respond(404, { error: "Live stream not found or not owned by this account." }, origin);
      return respond(200, { stream: data }, origin);
    }

    if (body.action === "start") {
      // Fail closed: never create a database row marked live until a secured
      // MediaMTX ingest/playback endpoint and scoped publishing credentials exist.
      return respond(503, {
        code: "MEDIA_SERVER_NOT_CONFIGURED",
        error: "Live publishing is not enabled until the media server is secured and connected.",
      }, origin);
    }

    return respond(400, { error: "Unsupported action." }, origin);
  } catch (error) {
    console.error("LIVORA live control error:", error);
    return respond(500, { error: "Unexpected live streaming control error." }, origin);
  }
});
