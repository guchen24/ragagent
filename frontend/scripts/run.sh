#!/usr/bin/env sh
set -eu

IMAGE="${IMAGE:-ghcr.io/guchen24/dongzhiyun-frontend:1.0.0}"
CONTAINER_NAME="${CONTAINER_NAME:-dongzhiyun-frontend}"
NETWORK_NAME="${NETWORK_NAME:-dongzhiyun-net}"
BACKEND_HOST="${BACKEND_HOST:-backend}"
BIND_ADDRESS="${BIND_ADDRESS:-0.0.0.0}"
PORT="${PORT:-80}"

docker info >/dev/null
if ! docker network inspect "$NETWORK_NAME" >/dev/null 2>&1; then
  docker network create "$NETWORK_NAME" >/dev/null
fi

if docker container inspect "$CONTAINER_NAME" >/dev/null 2>&1; then
  docker rm --force "$CONTAINER_NAME" >/dev/null
fi

docker run --detach \
  --name "$CONTAINER_NAME" \
  --network "$NETWORK_NAME" \
  --restart unless-stopped \
  --publish "$BIND_ADDRESS:$PORT:80" \
  --env "BACKEND_API_URL=http://$BACKEND_HOST:9380" \
  --env "BACKEND_ADMIN_URL=http://$BACKEND_HOST:9381" \
  "$IMAGE"

echo "Frontend is available at http://localhost:$PORT/"
