#!/usr/bin/env sh
set -eu

for name in dongzhiyun-es01 dongzhiyun-mysql dongzhiyun-minio dongzhiyun-redis; do
  if docker container inspect "$name" >/dev/null 2>&1; then
    docker rm --force "$name" >/dev/null
    echo "Removed container $name"
  fi
done

echo "Named volumes were preserved."
