# LIVORA live streaming foundation

## Current scope

This change establishes the database layer for a real live-streaming feature. It is deliberately isolated from the production Mainnet project.

- `live_streams` stores stream ownership, title, category, lifecycle, and media-server path references.
- `live_chat_messages` stores persistent chat messages.
- Row Level Security restricts stream creation and updates to the authenticated host, and restricts chat writes to the authenticated sender while the stream is live.
- Both tables require the existing active-LIVORA-account guard.
- Chat messages are added to the `supabase_realtime` publication for client-side realtime subscriptions.

## Media transport decision

Use self-hosted [MediaMTX](https://github.com/bluenviron/mediamtx) as the open-source media plane and WebRTC for browser/mobile-web playback and publishing. MediaMTX supports browser WebRTC publishing and WHIP/WHEP endpoints; see the [official WebRTC documentation](https://mediamtx.org/docs/forward/webrtc) and [configuration reference](https://mediamtx.org/docs/references/configuration-file).

Do not expose a MediaMTX instance with its default permissive publishing configuration. Before enabling public traffic, the next implementation stage must:

1. Provision a dedicated HTTPS/WSS-capable host and reachable UDP/TCP ICE ports (including a TURN fallback for restrictive networks).
2. Configure MediaMTX authentication using a server-side authorization endpoint or short-lived scoped JWTs. Never put a MediaMTX admin credential or Supabase service-role key in the browser.
3. Implement a Supabase Edge Function that authorizes stream creation, issues short-lived publish/read credentials, and checks stream ownership/status.
4. Add browser WHIP publisher and WHEP player components, including camera/microphone permission UX, reconnect handling, and cleanup.
5. Replace the sample-only LiveHub stream cards with database-backed streams and chat.
6. Add load tests for concurrent publishers, viewers, chat throughput, and reconnect storms before increasing rollout.

## Cost and scaling

MediaMTX is open source; the hosting, bandwidth, TURN relay, and egress are not automatically free. Use a free eligible compute tier only if its resource and bandwidth limits are sufficient. Do not enable paid services or automatic billing without explicit approval.

A target of 15,000 registered users is not a claim that one server can sustain 15,000 simultaneous viewers. Capacity must be measured with the selected host, network, bitrate, and fan-out topology. For larger audiences, use multiple media nodes and a CDN/relay strategy after load testing.

## Verification

The migration was applied to the isolated `LIVORA-MULTIACCOUNT-TEST` Supabase project. Verification confirmed both tables exist with RLS enabled and five policies in total; chat is present in the `supabase_realtime` publication.

This is a foundation only. It does not yet make the current LiveHub UI a working live video product, and it has not been merged into `main` or deployed to production.
