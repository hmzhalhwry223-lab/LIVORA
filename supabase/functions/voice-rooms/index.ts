import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { AccessToken } from "npm:livekit-server-sdk@2.20.2";

const allowedOrigins = new Set([
  "https://livora-6kb.pages.dev",
  "https://livora9535.pinet.com",
  "https://livora-social-lilac.vercel.app",
  "http://localhost:5173",
]);
const cors = (origin: string | null) => ({
  "Access-Control-Allow-Origin": origin && allowedOrigins.has(origin) ? origin : "null",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
});
const reply = (status: number, body: Record<string, unknown>, origin: string | null) =>
  new Response(JSON.stringify(body), { status, headers: cors(origin) });

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) });
  if (req.method !== "POST") return reply(405, { error: "Method not allowed." }, origin);

  try {
    const authorization = req.headers.get("Authorization") || "";
    const jwt = authorization.replace(/^Bearer\s+/i, "");
    if (!jwt || jwt === authorization) return reply(401, { error: "Please sign in to LIVORA." }, origin);

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const livekitUrl = Deno.env.get("LIVEKIT_URL");
    const livekitKey = Deno.env.get("LIVEKIT_API_KEY");
    const livekitSecret = Deno.env.get("LIVEKIT_API_SECRET");
    if (!supabaseUrl || !serviceKey || !livekitUrl || !livekitKey || !livekitSecret) {
      return reply(500, { error: "Voice rooms are not configured on the server." }, origin);
    }

    const admin = createClient(supabaseUrl, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data: authData, error: authError } = await admin.auth.getUser(jwt);
    const user = authData?.user;
    if (authError || !user) return reply(401, { error: "Your LIVORA session has expired. Sign in again." }, origin);

    const { data: profile, error: profileError } = await admin
      .from("profiles").select("id, username, display_name, avatar_url").eq("id", user.id).maybeSingle();
    if (profileError || !profile) return reply(403, { error: "Your LIVORA profile could not be verified." }, origin);

    const body = await req.json().catch(() => ({}));
    const action = body?.action;
    if (!["list", "create", "join", "end"].includes(action)) {
      return reply(400, { error: "Unsupported voice-room action." }, origin);
    }

    if (action === "list") {
      const { data, error } = await admin.from("voice_rooms")
        .select("id, room_name, title, host_id, status, created_at")
        .eq("status", "active").order("created_at", { ascending: false }).limit(50);
      if (error) throw error;
      const hostIds = [...new Set((data || []).map((room: any) => room.host_id))];
      const { data: hosts } = hostIds.length
        ? await admin.from("profiles").select("id, username, display_name, avatar_url").in("id", hostIds)
        : { data: [] as any[] };
      const hostMap = new Map((hosts || []).map((host: any) => [host.id, host]));
      return reply(200, { rooms: (data || []).map((room: any) => ({ ...room, host: hostMap.get(room.host_id) || null })) }, origin);
    }

    const roomId = typeof body?.roomId === "string" ? body.roomId : "";
    if (action === "create") {
      const title = typeof body?.title === "string" ? body.title.trim().slice(0, 80) : "";
      if (!title) return reply(400, { error: "Enter a room name." }, origin);
      const roomName = "livora-" + crypto.randomUUID();
      const { data: room, error } = await admin.from("voice_rooms")
        .insert({ room_name: roomName, title, host_id: user.id })
        .select("id, room_name, title, host_id, status, created_at").single();
      if (error) throw error;
      const token = new AccessToken(livekitKey, livekitSecret, {
        identity: user.id,
        name: profile.display_name || profile.username || "LIVORA member",
        ttl: "2h",
      });
      token.addGrant({ roomJoin: true, room: roomName, canPublish: true, canSubscribe: true, canPublishData: false });
      return reply(200, { room, serverUrl: livekitUrl, token: await token.toJwt(), isHost: true }, origin);
    }

    if (!roomId) return reply(400, { error: "A room ID is required." }, origin);
    const { data: room, error: roomError } = await admin.from("voice_rooms")
      .select("id, room_name, title, host_id, status, created_at")
      .eq("id", roomId).maybeSingle();
    if (roomError) throw roomError;
    if (!room || room.status !== "active") return reply(404, { error: "This voice room is no longer available." }, origin);

    if (action === "end") {
      if (room.host_id !== user.id) return reply(403, { error: "Only the room host can end this room." }, origin);
      const { error } = await admin.from("voice_rooms")
        .update({ status: "ended", ended_at: new Date().toISOString() }).eq("id", roomId).eq("host_id", user.id);
      if (error) throw error;
      return reply(200, { success: true }, origin);
    }

    const token = new AccessToken(livekitKey, livekitSecret, {
      identity: user.id,
      name: profile.display_name || profile.username || "LIVORA member",
      ttl: "2h",
    });
    token.addGrant({ roomJoin: true, room: room.room_name, canPublish: true, canSubscribe: true, canPublishData: false });
    return reply(200, { room, serverUrl: livekitUrl, token: await token.toJwt(), isHost: room.host_id === user.id }, origin);
  } catch (error) {
    console.error("voice-rooms error:", error);
    return reply(500, { error: "Something went wrong while handling the voice room." }, origin);
  }
});