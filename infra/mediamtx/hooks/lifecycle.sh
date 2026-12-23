#!/bin/sh
set -eu

EVENT="${1:-}"
STREAM_PATH="${2:-}"
SECRET_FILE="/run/secrets/livora_webhook_secret"
ENDPOINT="https://wydonesmxsfcfymiijos.supabase.co/functions/v1/mediamtx-lifecycle"

case "$EVENT" in
  ready|not_ready) ;;
  *) echo "Unsupported lifecycle event" >&2; exit 2 ;;
esac

case "$STREAM_PATH" in
  ????????-????-????-????-????????????) ;;
  *) echo "Invalid stream path" >&2; exit 2 ;;
esac

if [ ! -r "$SECRET_FILE" ]; then
  echo "Media lifecycle secret is not mounted" >&2
  exit 1
fi

SECRET="$(cat "$SECRET_FILE")"
if [ "${#SECRET}" -lt 32 ]; then
  echo "Media lifecycle secret is too short" >&2
  exit 1
fi

curl --fail --silent --show-error --connect-timeout 3 --max-time 8 \
  --retry 3 --retry-all-errors --retry-delay 1 \
  -X POST "$ENDPOINT" \
  -H "Authorization: Bearer $SECRET" \
  -H "Content-Type: application/json" \
  --data-binary "{\"event\":\"$EVENT\",\"path\":\"$STREAM_PATH\"}"
