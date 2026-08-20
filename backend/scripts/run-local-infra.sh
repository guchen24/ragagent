#!/usr/bin/env sh
set -eu

SCRIPT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
NETWORK_NAME="${NETWORK_NAME:-dongzhiyun-net}"
ENV_FILE="${ENV_FILE:-$SCRIPT_DIR/../deploy/.env}"
ELASTICSEARCH_IMAGE="${ELASTICSEARCH_IMAGE:-elasticsearch:8.11.3}"
MYSQL_IMAGE="${MYSQL_IMAGE:-mysql:8.0.40}"
MINIO_IMAGE="${MINIO_IMAGE:-pgsty/minio:RELEASE.2026-03-25T00-00-00Z}"
REDIS_IMAGE="${REDIS_IMAGE:-valkey/valkey:8}"
ES_MEMORY="${ES_MEMORY:-4g}"
PUBLISH_PORTS="${PUBLISH_PORTS:-false}"

if [ ! -f "$ENV_FILE" ]; then
  echo "Environment file not found: $ENV_FILE" >&2
  exit 1
fi

env_value() {
  awk -v key="$1" 'index($0, key "=") == 1 { sub(/^[^=]*=/, ""); print; exit }' "$ENV_FILE"
}

assert_secret() {
  value="$(env_value "$1")"
  case "$value" in
    ""|change-me|replace-me|changeme)
      echo "$1 is missing or still uses a placeholder in $ENV_FILE" >&2
      exit 1
      ;;
  esac
}

for name in ELASTIC_PASSWORD MYSQL_PASSWORD MYSQL_ROOT_PASSWORD MINIO_PASSWORD MINIO_ROOT_PASSWORD REDIS_PASSWORD; do
  assert_secret "$name"
done

if [ "$(env_value MYSQL_PASSWORD)" != "$(env_value MYSQL_ROOT_PASSWORD)" ]; then
  echo "MYSQL_PASSWORD and MYSQL_ROOT_PASSWORD must match." >&2
  exit 1
fi
if [ "$(env_value MINIO_USER)" != "$(env_value MINIO_ROOT_USER)" ] ||
   [ "$(env_value MINIO_PASSWORD)" != "$(env_value MINIO_ROOT_PASSWORD)" ]; then
  echo "MINIO_USER/MINIO_PASSWORD must match MINIO_ROOT_USER/MINIO_ROOT_PASSWORD." >&2
  exit 1
fi

docker info >/dev/null
if ! docker network inspect "$NETWORK_NAME" >/dev/null 2>&1; then
  docker network create "$NETWORK_NAME" >/dev/null
fi

remove_if_exists() {
  if docker container inspect "$1" >/dev/null 2>&1; then
    docker rm --force "$1" >/dev/null
  fi
}

ES_PORT_ARGS=""
MYSQL_PORT_ARGS=""
MINIO_PORT_ARGS=""
REDIS_PORT_ARGS=""
if [ "$PUBLISH_PORTS" = "true" ]; then
  ES_PORT_ARGS="--publish 127.0.0.1:1200:9200"
  MYSQL_PORT_ARGS="--publish 127.0.0.1:3306:3306"
  MINIO_PORT_ARGS="--publish 127.0.0.1:9000:9000 --publish 127.0.0.1:9001:9001"
  REDIS_PORT_ARGS="--publish 127.0.0.1:6379:6379"
fi

remove_if_exists dongzhiyun-es01
# Intentional word splitting for the static optional port arguments.
docker run --detach --name dongzhiyun-es01 \
  --network "$NETWORK_NAME" --network-alias es01 \
  --restart unless-stopped --env-file "$ENV_FILE" \
  --env node.name=es01 \
  --env discovery.type=single-node \
  --env xpack.security.enabled=true \
  --env xpack.security.http.ssl.enabled=false \
  --env xpack.security.transport.ssl.enabled=false \
  --memory "$ES_MEMORY" \
  --volume dongzhiyun_esdata01:/usr/share/elasticsearch/data \
  $ES_PORT_ARGS "$ELASTICSEARCH_IMAGE"

remove_if_exists dongzhiyun-mysql
docker run --detach --name dongzhiyun-mysql \
  --network "$NETWORK_NAME" --network-alias mysql \
  --restart unless-stopped --env-file "$ENV_FILE" \
  --volume dongzhiyun_mysql_data:/var/lib/mysql \
  $MYSQL_PORT_ARGS "$MYSQL_IMAGE" \
  --max_connections=1000 \
  --character-set-server=utf8mb4 \
  --collation-server=utf8mb4_unicode_ci \
  --default-authentication-plugin=mysql_native_password

remove_if_exists dongzhiyun-minio
docker run --detach --name dongzhiyun-minio \
  --network "$NETWORK_NAME" --network-alias minio \
  --restart unless-stopped --env-file "$ENV_FILE" \
  --volume dongzhiyun_minio_data:/data \
  $MINIO_PORT_ARGS "$MINIO_IMAGE" \
  server --console-address :9001 /data

remove_if_exists dongzhiyun-redis
docker run --detach --name dongzhiyun-redis \
  --network "$NETWORK_NAME" --network-alias redis \
  --restart unless-stopped --env-file "$ENV_FILE" \
  --volume dongzhiyun_redis_data:/data \
  $REDIS_PORT_ARGS "$REDIS_IMAGE" sh -c \
  'exec redis-server --requirepass "$REDIS_PASSWORD" --maxmemory 128mb --maxmemory-policy allkeys-lru'

echo "Local infrastructure started on Docker network $NETWORK_NAME."
echo "Named volumes were created or reused."
