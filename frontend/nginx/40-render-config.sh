#!/bin/sh
set -eu

: "${BACKEND_API_URL:=http://backend:9380}"
: "${BACKEND_ADMIN_URL:=http://backend:9381}"

export BACKEND_API_URL BACKEND_ADMIN_URL

envsubst '${BACKEND_API_URL} ${BACKEND_ADMIN_URL}' \
  < /etc/nginx/templates-src/default.conf.template \
  > /etc/nginx/conf.d/default.conf

nginx -t
