#!/usr/bin/env bash
set -euo pipefail

cd /ragflow

export HOST_ID="${HOST_ID:-$(hostname)}"
export TASK_WORKERS="${TASK_WORKERS:-1}"
export ENABLE_ADMIN_SERVER="${ENABLE_ADMIN_SERVER:-true}"
export ENABLE_DATA_SYNC="${ENABLE_DATA_SYNC:-true}"
export ENABLE_MCP_SERVER="${ENABLE_MCP_SERVER:-false}"
export MCP_HOST="${MCP_HOST:-0.0.0.0}"
export MCP_PORT="${MCP_PORT:-9382}"
export MCP_BASE_URL="${MCP_BASE_URL:-http://127.0.0.1:9380}"
export MCP_MODE="${MCP_MODE:-host}"
export MCP_HOST_API_KEY="${MCP_HOST_API_KEY:-}"

python3 - <<'PY'
import os
import re
from pathlib import Path

template = Path("/ragflow/conf/service_conf.yaml.template")
target = Path("/ragflow/conf/service_conf.yaml")
pattern = re.compile(r"\$\{([A-Za-z_][A-Za-z0-9_]*)(?::-([^}]*))?\}")

def replace(match: re.Match[str]) -> str:
    name, default = match.group(1), match.group(2)
    value = os.environ.get(name)
    return value if value not in (None, "") else (default or "")

target.write_text(pattern.sub(replace, template.read_text(encoding="utf-8")), encoding="utf-8")
PY

python3 - <<'PY'
import os
import socket
import sys
import time

timeout = max(1, int(os.environ.get("STARTUP_TIMEOUT_SECONDS", "180")))
services = [
    ("mysql", os.environ.get("MYSQL_HOST", "mysql"), int(os.environ.get("MYSQL_PORT", "3306"))),
    ("redis", os.environ.get("REDIS_HOST", "redis"), int(os.environ.get("REDIS_PORT", "6379"))),
    ("minio", os.environ.get("MINIO_HOST", "minio"), int(os.environ.get("MINIO_PORT", "9000"))),
]

engine = os.environ.get("DOC_ENGINE", "elasticsearch")
if engine == "elasticsearch":
    services.append(("elasticsearch", os.environ.get("ES_HOST", "es01"), int(os.environ.get("ES_PORT", "9200"))))
elif engine == "opensearch":
    services.append(("opensearch", os.environ.get("OS_HOST", "opensearch01"), int(os.environ.get("OS_PORT", "9201"))))

deadline = time.monotonic() + timeout
for name, host, port in services:
    while True:
        try:
            with socket.create_connection((host, port), timeout=3):
                print(f"Dependency ready: {name} ({host}:{port})", flush=True)
                break
        except OSError as exc:
            if time.monotonic() >= deadline:
                print(f"Dependency unavailable after {timeout}s: {name} ({host}:{port}): {exc}", file=sys.stderr)
                raise SystemExit(1)
            time.sleep(2)
PY

echo "Initializing database tables..."
python3 -c "from api.db.db_models import init_database_tables; init_database_tables()"
echo "Database tables initialized."

echo "Running database migrations..."
PY=python3 tools/scripts/run_migrations.sh conf/service_conf.yaml
echo "Database migrations completed."

exec /usr/bin/supervisord -n -c /ragflow/docker/supervisord.conf.template
