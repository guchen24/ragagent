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
import sys

placeholders = {
    "",
    "replace-me",
    "changeme",
    "change-me",
    "your-secret-password-here",
    "your-secret-key-here",
}
required = ("ELASTIC_PASSWORD", "MYSQL_PASSWORD", "MINIO_PASSWORD", "REDIS_PASSWORD")
errors = []
for name in required:
    value = os.environ.get(name, "").strip()
    if value.casefold() in placeholders:
        errors.append(f"{name} is missing or still uses a placeholder")

if os.environ.get("ENABLE_MCP_SERVER", "false").strip().casefold() == "true":
    if os.environ.get("MCP_MODE", "host").strip().casefold() == "self-host":
        if os.environ.get("MCP_HOST_API_KEY", "").strip().casefold() in placeholders:
            errors.append("MCP_HOST_API_KEY is required when self-host MCP is enabled")

if errors:
    print("Startup configuration validation failed:", file=sys.stderr)
    for error in errors:
        print(f"- {error}", file=sys.stderr)
    raise SystemExit(1)
PY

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
import base64
import os
import ssl
import socket
import sys
import time
import urllib.error
import urllib.request

try:
    timeout = max(1, int(os.environ.get("STARTUP_TIMEOUT_SECONDS", "180")))
except ValueError:
    print("STARTUP_TIMEOUT_SECONDS must be a positive integer", file=sys.stderr)
    raise SystemExit(1)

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

print(
    "Startup configuration: "
    f"doc_engine={engine}, timeout={timeout}s, "
    + ", ".join(f"{name}={host}:{port}" for name, host, port in services),
    flush=True,
)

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

if engine in {"elasticsearch", "opensearch"}:
    if engine == "elasticsearch":
        scheme = os.environ.get("ES_SCHEME", "http")
        host = os.environ.get("ES_HOST", "es01")
        port = int(os.environ.get("ES_PORT", "9200"))
        username = os.environ.get("ES_USER", "elastic")
        password = os.environ.get("ELASTIC_PASSWORD", "")
    else:
        scheme = os.environ.get("OS_SCHEME", "http")
        host = os.environ.get("OS_HOST", "opensearch01")
        port = int(os.environ.get("OS_PORT", "9201"))
        username = os.environ.get("OS_USER", "admin")
        password = os.environ.get("OPENSEARCH_PASSWORD", "")

    url = f"{scheme}://{host}:{port}/"
    token = base64.b64encode(f"{username}:{password}".encode()).decode()
    request = urllib.request.Request(url, headers={"Authorization": f"Basic {token}"})
    while True:
        try:
            if scheme.casefold() == "https":
                response = urllib.request.urlopen(request, timeout=5, context=ssl.create_default_context())
            else:
                response = urllib.request.urlopen(request, timeout=5)
            with response:
                status = response.status
            if 200 <= status < 300:
                print(f"Dependency authenticated: {engine} ({host}:{port})", flush=True)
                break
            if status == 401:
                print(f"{engine} authentication failed; check the configured password", file=sys.stderr)
                raise SystemExit(1)
            if time.monotonic() >= deadline:
                print(f"Dependency unavailable after {timeout}s: {engine} HTTP status {status}", file=sys.stderr)
                raise SystemExit(1)
        except urllib.error.HTTPError as exc:
            if exc.code == 401:
                print(f"{engine} authentication failed; check the configured password", file=sys.stderr)
                raise SystemExit(1)
            if time.monotonic() >= deadline:
                print(f"Dependency unavailable after {timeout}s: {engine} HTTP status {exc.code}", file=sys.stderr)
                raise SystemExit(1)
        except (OSError, urllib.error.URLError) as exc:
            if time.monotonic() >= deadline:
                print(f"Dependency unavailable after {timeout}s: {engine} HTTP check failed: {exc}", file=sys.stderr)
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
