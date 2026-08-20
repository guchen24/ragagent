FROM node:20-bookworm-slim AS builder

WORKDIR /app

COPY package.json package-lock.json ./

COPY . .

ARG NPM_REGISTRY=https://registry.npmjs.org
ARG NPM_VERSION=11.6.2
ARG VITE_BASE_URL=/
ARG NODE_MAX_OLD_SPACE_SIZE=4096
ARG APP_VERSION=1.0.0
ENV VITE_BASE_URL=${VITE_BASE_URL} \
    VITE_BUILD_SOURCEMAP=false \
    VITE_MINIFY=esbuild \
    NODE_OPTIONS=--max-old-space-size=${NODE_MAX_OLD_SPACE_SIZE}

RUN --mount=type=cache,id=dongzhiyun-frontend-npm-v2,target=/root/.npm,sharing=locked \
    --mount=type=cache,id=dongzhiyun-frontend-node-modules-v2,target=/app/node_modules,sharing=locked \
    set -eux; \
    npm install --global npm@${NPM_VERSION} --registry=${NPM_REGISTRY}; \
    attempt=1; \
    while ! npm ci \
        --registry=${NPM_REGISTRY} \
        --replace-registry-host=always \
        --maxsockets=4 \
        --fetch-retries=5 \
        --fetch-retry-factor=2 \
        --fetch-retry-mintimeout=20000 \
        --fetch-retry-maxtimeout=120000 \
        --fetch-timeout=900000 \
        --no-audit \
        --no-fund; do \
        if [ "${attempt}" -ge 3 ]; then \
            echo "npm ci failed after ${attempt} attempts" >&2; \
            exit 1; \
        fi; \
        attempt=$((attempt + 1)); \
        echo "npm ci failed; retrying with the populated npm cache (attempt ${attempt}/3)" >&2; \
        rm -rf node_modules; \
        sleep $((attempt * 10)); \
    done; \
    test -x node_modules/.bin/vite; \
    npm run build

FROM nginx:alpine AS runtime

ARG APP_VERSION=1.0.0
LABEL org.opencontainers.image.title="Dongzhiyun Frontend" \
      org.opencontainers.image.description="Dongzhiyun browser UI and same-origin API gateway" \
      org.opencontainers.image.version="${APP_VERSION}" \
      org.opencontainers.image.source="https://github.com/guchen24/dongzhiyun-frontend"

ENV BACKEND_API_URL=http://backend:9380 \
    BACKEND_ADMIN_URL=http://backend:9381

COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx/default.conf.template /etc/nginx/templates-src/default.conf.template
COPY nginx/40-render-config.sh /docker-entrypoint.d/40-render-config.sh

RUN chmod +x /docker-entrypoint.d/40-render-config.sh \
    && rm -f /etc/nginx/conf.d/default.conf

EXPOSE 80

HEALTHCHECK --interval=10s --timeout=3s --retries=12 \
    CMD wget -qO- http://127.0.0.1/healthz || exit 1
