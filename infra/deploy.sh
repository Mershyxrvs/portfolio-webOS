#!/bin/sh
# Deploy one immutable GHCR image tag on the VPS, health-gated, with rollback.
# Usage (CI):  infra/deploy.sh sha-<short-commit>
# Keeps the previous IMAGE_TAG from /opt/pf-web/.env and restores it if the
# health check fails. Run as the `deploy` user; requires docker + curl.
set -eu

TAG="${1:?usage: deploy.sh <image-tag>}"
cd "$(dirname "$0")/.."
ENV_FILE=".env"
touch "$ENV_FILE"

env_value() {
  grep "^$1=" "$ENV_FILE" 2>/dev/null | tail -n 1 | cut -d= -f2- || true
}

HTTP_PORT="${HTTP_PORT:-$(env_value HTTP_PORT)}"
HTTP_PORT="${HTTP_PORT:-8081}"
USE_TLS="${USE_TLS:-$(env_value USE_TLS)}"
USE_TLS="${USE_TLS:-0}"
export HTTP_PORT USE_TLS

previous_tag() {
  grep '^IMAGE_TAG=' "$ENV_FILE" 2>/dev/null | tail -n 1 | cut -d= -f2- || true
}

set_tag() {
  tmp="$(mktemp)"
  grep -v '^IMAGE_TAG=' "$ENV_FILE" > "$tmp" || true
  printf 'IMAGE_TAG=%s\n' "$1" >> "$tmp"
  mv "$tmp" "$ENV_FILE"
}

PREVIOUS="$(previous_tag)"
echo "Deploying ghcr.io/mershyxrvs/pf-web:${TAG} (previous: ${PREVIOUS:-none})"
set_tag "$TAG"

# shellcheck disable=SC2086 # HTTP_PORT/USE_TLS expansion is intentional
compose() {
  if [ "${USE_TLS:-0}" = "1" ]; then
    docker compose -f docker-compose.yml -f docker-compose.tls.yml "$@"
  else
    docker compose -f docker-compose.yml "$@"
  fi
}

compose pull web
compose up -d web

healthy=0
for _ in $(seq 1 15); do
  if curl -fs "http://127.0.0.1:${HTTP_PORT}/healthz" >/dev/null 2>&1; then
    healthy=1
    break
  fi
  sleep 2
done

if [ "$healthy" != "1" ]; then
  echo "Health check FAILED for ${TAG}" >&2
  if [ -n "$PREVIOUS" ]; then
    echo "Rolling back to ${PREVIOUS}" >&2
    set_tag "$PREVIOUS"
    compose pull web
    compose up -d web
  fi
  exit 1
fi

echo "Healthy: ${TAG}"
docker image prune -f >/dev/null 2>&1 || true
