#!/usr/bin/env sh
set -eu

SCRIPT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
IMAGE="${IMAGE:-ghcr.io/guchen24/dongzhiyun-backend:1.0.0}"
CONTAINER_NAME="${CONTAINER_NAME:-dongzhiyun-backend}"
NETWORK_NAME="${NETWORK_NAME:-dongzhiyun-net}"
ENV_FILE="${ENV_FILE:-$SCRIPT_DIR/../deploy/.env}"
PUBLISH_PORTS="${PUBLISH_PORTS:-false}"

if [ ! -f "$ENV_FILE" ]; then
  echo "Environment file not found: $ENV_FILE" >&2
  echo "Copy deploy/.env.example to deploy/.env and replace all placeholders." >&2
  exit 1
fi

docker info >/dev/null
if ! docker network inspect "$NETWORK_NAME" >/dev/null 2>&1; then
  docker network create "$NETWORK_NAME" >/dev/null
fi

if docker container inspect "$CONTAINER_NAME" >/dev/null 2>&1; then
  docker rm --force "$CONTAINER_NAME" >/dev/null
fi

set -- docker run --detach \
  --name "$CONTAINER_NAME" \
  --network "$NETWORK_NAME" \
  --network-alias backend \
  --restart unless-stopped \
  --env-file "$ENV_FILE" \
  --add-host host.docker.internal:host-gateway \
  --volume dongzhiyun-backend-logs:/ragflow/logs

if [ "$PUBLISH_PORTS" = "true" ]; then
  set -- "$@" \
    --publish 127.0.0.1:9380:9380 \
    --publish 127.0.0.1:9381:9381 \
    --publish 127.0.0.1:9382:9382
fi

set -- "$@" "$IMAGE"
"$@"
