# LIVORA live streaming foundation

## Current scope

This change establishes the database and authenticated control-plane foundation for a real live-streaming feature. It is deliberately isolated from the production Mainnet project.

- `live_streams` stores stream ownership, title, category, lifecycle, and media-server path references.
- `live_chat_messages` stores persistent chat messages.
- Row Level Security restricts stream creation and updates to the authenticated host, and restricts chat writes to the authenticated sender while the stream is live. New stream rows start as `preparing`; authenticated clients cannot insert or update a row into `live`. Only a trusted server-side media lifecycle integration may activate a stream after MediaMTX confirms publishing.
- Both tables require the existing active-LIVORA-account guard.
- Chat messages are added to the `supabase_realtime` publication for client-side realtime subscriptions.
- `supabase/functions/live-stream-control/index.ts` is an authenticated Edge Function. It verifies the caller's Supabase session, uses the caller JWT for data access (so RLS remains in force), lists live streams, and allows a host to end their own stream.
- The `live-stream-control` Edge Function verifies user sessions and supports stream listing/ending; it deliberately rejects `start` with `MEDIA_SERVER_NOT_CONFIGURED` until a secured MediaMTX endpoint and scoped media credentials are provisioned. The database lifecycle guard is also fail-closed: direct client inserts are `preparing` only, and client updates cannot set `status = 'live'`.
- The `mediamtx-auth` Edge Function is deployed to the isolated test project with gateway JWT verification disabled only because MediaMTX sends its own JSON auth payload. It manually validates the supplied Supabase access token and enforces active-account RLS on the stream lookup. Only the stream owner may publish, and the owner may connect while the row is `preparing` (or remain connected while `live`); viewers may read only `live` streams. Empty/unsupported requests fail closed. This does not activate a stream: a separate trusted media lifecycle callback is still required to change `preparing` to `live` after MediaMTX confirms readiness.
- `infra/mediamtx/` contains a pinned MediaMTX Docker Compose template and a test-only WebRTC config. The config disables unused protocols and administrative surfaces, delegates every media action to the test auth function, keeps the WHIP/WHEP HTTP listener bound to localhost, and exposes only the UDP media port in the sample compose file.

## Media transport decision

Use self-hosted [MediaMTX](https://github.com/bluenviron/mediamtx) as the open-source media plane and WebRTC for browser/mobile-web playback and publishing. MediaMTX supports browser WebRTC publishing and WHIP/WHEP endpoints; see the [official WebRTC documentation](https://mediamtx.org/docs/forward/webrtc) and [configuration reference](https://mediamtx.org/docs/references/configuration-file).

Do not expose a MediaMTX instance with its default permissive publishing configuration. Before enabling public traffic, the next implementation stage must:

1. Provision a dedicated HTTPS/WSS-capable host and reachable UDP/TCP ICE ports (including a TURN fallback for restrictive networks).
2. Configure MediaMTX authentication using a server-side authorization endpoint or short-lived scoped JWTs. Never put a MediaMTX admin credential or Supabase service-role key in the browser.
3. Configure the MediaMTX host, public HTTPS reverse proxy, public ICE address, and TURN fallback where required. The sample configuration is not a running server and has not been network-tested.
4. The feature branch now includes browser WHIP publishing and WHEP viewing in `LiveHub`, including camera/microphone permission UX, ICE discovery, session cleanup, and a host stop action.
5. The branch includes a `mediamtx-lifecycle` Edge Function. It uses the service-role key server-side only, accepts only a high-entropy bearer secret, and idempotently transitions `preparing` to `live` on `runOnReady`, then `live` to `ended` on `runOnNotReady`. It requires `LIVORA_MEDIAMTX_WEBHOOK_SECRET` to be configured in the isolated test project.
6. Add load tests for concurrent publishers, viewers, chat throughput, and reconnect storms before increasing rollout.

## Cost and scaling

MediaMTX is open source; the hosting, bandwidth, TURN relay, and egress are not automatically free. Use a free eligible compute tier only if its resource and bandwidth limits are sufficient. Do not enable paid services or automatic billing without explicit approval.

The initial acceptance target is **200 concurrent viewers** (not 200 registered users). This is a test target, not a capacity claim. Actual capacity depends on host CPU/network, stream bitrate, viewer geography, chat load, and WebRTC connectivity.

Bandwidth must be budgeted before choosing a free host. As a planning estimate for one stream delivered continuously to 200 viewers:
- At 250 kbit/s per viewer: about 50 Mbit/s outbound and 16.2 TB per 30 days.
- At 500 kbit/s per viewer: about 100 Mbit/s outbound and 32.4 TB per 30 days.
- A 10 TB monthly egress allowance would support only about 154 kbit/s per viewer at 200 viewers continuously for 30 days, before protocol overhead and other traffic.

Real usage will be lower if streams are not watched continuously, but these figures show why a free compute instance alone does not guarantee free 200-viewer delivery. Prefer adaptive low-bitrate renditions and measure real egress; do not promise 200 viewers until the full path passes load tests. No paid host, TURN relay, CDN, or billing upgrade may be enabled without explicit user approval.

A target of 15,000 registered users is not a claim that one server can sustain 15,000 simultaneous viewers. Capacity must be measured with the selected host, network, bitrate, and fan-out topology. For larger audiences, use multiple media nodes and a CDN/relay strategy only after reviewing the cost and obtaining approval.

## Verification

The migration was applied to the isolated `LIVORA-MULTIACCOUNT-TEST` Supabase project. Verification confirmed both tables exist with RLS enabled and five policies in total; chat is present in the `supabase_realtime` publication.

Both `live-stream-control` (gateway JWT verification enabled) and `mediamtx-auth` (manual Supabase access-token verification for MediaMTX's JSON callback) are deployed to the isolated test project. A follow-up project check confirmed the functions are active and the two live-stream tables plus all five policies remain present. The test project still reports pre-existing security warnings: leaked-password protection is disabled and 19 public SECURITY DEFINER functions are flagged; those existing functions were not changed by this work.

This is still a foundation only. The LiveHub WHEP playback path is implemented on the feature branch but cannot connect until `VITE_LIVE_MEDIA_BASE_URL`, a secured MediaMTX host, DNS/TLS reverse proxy, and public ICE networking are configured. The WHIP publisher and lifecycle callback code are present on the feature branch, and the lifecycle Edge Function is active in the isolated test project. The webhook secret is not configured, no MediaMTX host or public DNS/TLS/ICE network is provisioned, and live end-to-end tests and load tests remain outstanding. Nothing has been merged into `main` or deployed to production.

## Secure MediaMTX lifecycle hook setup (test only)

The MediaMTX image is built from the pinned official binary plus Alpine `curl` and CA certificates so the built-in `runOnReady` / `runOnNotReady` hooks can call the test lifecycle Edge Function. The webhook secret is mounted as a Docker secret; it is not stored in Git or placed in browser code.

Before starting the container:

1. Generate a random secret with at least 32 bytes of entropy (for example, `openssl rand -hex 32`).
2. Add that exact value as the Supabase Edge Function secret `LIVORA_MEDIAMTX_WEBHOOK_SECRET` in the isolated `LIVORA-MULTIACCOUNT-TEST` project. Do not use the production/Mainnet project.
3. Save the same value to `infra/mediamtx/secrets/livora_webhook_secret` on the media host. This path is ignored by Git.
4. Build and start with `docker compose up -d --build` from `infra/mediamtx`.
5. Configure the public HTTPS reverse proxy and WebRTC ICE address before allowing remote clients. The media host is not provisioned or exposed by this repository change.

The lifecycle function deliberately returns 401 until the secret is configured. Do not weaken or bypass this check. No secret value belongs in this repository, Docker image, browser bundle, or logs.
