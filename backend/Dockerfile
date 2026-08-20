FROM scratch AS backend-source

# Normalize the repository layout in a tiny stage so the large runtime image
# receives the complete backend overlay in a single filesystem layer.
COPY python/admin /overlay/admin
COPY python/api /overlay/api
COPY python/conf /overlay/conf
COPY python/deepdoc /overlay/deepdoc
COPY python/rag /overlay/rag
COPY python/agent /overlay/agent
COPY python/common /overlay/common
COPY python/memory /overlay/memory
COPY go/mcp /overlay/mcp
COPY tools/tools/scripts /overlay/tools/scripts
COPY docs/docs/references/http_api_reference.md /overlay/docs/references/http_api_reference.md
COPY config/service_conf.yaml.template /overlay/conf/service_conf.yaml.template
COPY docker/entrypoint.sh /overlay/docker/entrypoint.sh
COPY docker/supervisord.conf.template /overlay/docker/supervisord.conf.template

FROM infiniflow/ragflow:v0.26.4

USER root
SHELL ["/bin/bash", "-c"]
WORKDIR /ragflow

ARG NEED_MIRROR=0
ARG APP_VERSION=1.0.0

LABEL org.opencontainers.image.title="Dongzhiyun Backend" \
      org.opencontainers.image.description="Dongzhiyun API, admin, ingestion workers and optional MCP service" \
      org.opencontainers.image.version="${APP_VERSION}" \
      org.opencontainers.image.source="https://github.com/guchen24/dongzhiyun-backend"

# The upstream image supplies the native parsing/runtime assets. This image
# removes the bundled web runtime and overlays the complete local backend.
RUN apt-get update \
    && apt-get install -y --no-install-recommends supervisor gettext-base \
    && (apt-mark unhold nginx nodejs npm || true) \
    && (apt-get purge -y --allow-change-held-packages nginx nginx-common nginx-core nodejs npm || true) \
    && apt-get autoremove -y \
    && rm -rf \
        /var/lib/apt/lists/* \
        /etc/nginx \
        /usr/lib/node_modules \
        /usr/local/lib/node_modules \
        /ragflow/web \
        /ragflow/frontend \
    && rm -f /usr/bin/node /usr/bin/npm /usr/bin/npx /usr/sbin/nginx

COPY config/pyproject.toml config/uv.lock ./
RUN if [ "${NEED_MIRROR}" = "1" ]; then \
        sed -i 's|pypi.org|mirrors.aliyun.com/pypi|g' uv.lock; \
    else \
        sed -i 's|mirrors.aliyun.com/pypi|pypi.org|g' uv.lock; \
        sed -i 's|pypi.tuna.tsinghua.edu.cn|pypi.org|g' uv.lock; \
        sed -i 's|gitee.com|github.com|g' uv.lock; \
    fi \
    && uv sync --python 3.13 --frozen --refresh-package litellm

RUN rm -rf admin api conf deepdoc rag agent common memory mcp tools/scripts

COPY --from=backend-source /overlay/ ./

RUN printf '%s\n' "${APP_VERSION}" > VERSION \
    && chmod +x docker/entrypoint.sh tools/scripts/*.sh

ENV VIRTUAL_ENV=/ragflow/.venv \
    PATH=/ragflow/.venv/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin \
    PYTHONPATH=/ragflow \
    RAGFLOW_HOST=0.0.0.0 \
    TASK_WORKERS=1 \
    ENABLE_ADMIN_SERVER=true \
    ENABLE_DATA_SYNC=true \
    ENABLE_MCP_SERVER=false \
    CORS_ALLOWED_ORIGINS=http://localhost

EXPOSE 9380 9381 9382

HEALTHCHECK --interval=15s --timeout=5s --start-period=90s --retries=12 \
    CMD curl -fsS http://127.0.0.1:9380/api/v1/system/ping || exit 1

ENTRYPOINT ["/ragflow/docker/entrypoint.sh"]
