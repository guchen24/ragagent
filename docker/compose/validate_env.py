"""Validate the small, security-sensitive part of a Compose environment.

This intentionally uses only the Python standard library so it can run before
Docker starts. It never prints credential values.
"""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path


PLACEHOLDERS = {
    "",
    "replace-me",
    "changeme",
    "change-me",
    "your-secret-password-here",
    "your-secret-key-here",
}
REQUIRED_CREDENTIALS = (
    "ELASTIC_PASSWORD",
    "MYSQL_PASSWORD",
    "MINIO_PASSWORD",
    "REDIS_PASSWORD",
)
INTERNAL_PORTS = {
    "ES_PORT": 9200,
    "MYSQL_PORT": 3306,
    "MINIO_PORT": 9000,
    "REDIS_PORT": 6379,
}
EXTERNAL_PORTS = (
    "EXPOSE_ES_PORT",
    "EXPOSE_MYSQL_PORT",
    "EXPOSE_MINIO_PORT",
    "EXPOSE_MINIO_CONSOLE_PORT",
    "EXPOSE_REDIS_PORT",
)
ENV_LINE = re.compile(r"^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$")


def load_env_file(path: Path) -> dict[str, str]:
    """Read simple .env and shell-style ``export KEY=value`` files."""

    values: dict[str, str] = {}
    for line_number, raw_line in enumerate(path.read_text(encoding="utf-8-sig").splitlines(), 1):
        line = raw_line.strip()
        if not line or line.startswith("#"):
            continue
        match = ENV_LINE.match(raw_line)
        if not match:
            raise ValueError(f"{path}:{line_number}: expected KEY=value")
        key, value = match.groups()
        if len(value) >= 2 and value[0] == value[-1] and value[0] in "'\"":
            value = value[1:-1]
        values[key] = value
    return values


def _is_placeholder(value: str | None) -> bool:
    return value is None or value.strip().casefold() in PLACEHOLDERS


def _check_port(values: dict[str, str], key: str, expected: int, errors: list[str]) -> None:
    value = values.get(key)
    if value is None or not value.strip():
        errors.append(f"{key} is required and must be {expected} inside the Compose network")
        return
    try:
        port = int(value)
    except ValueError:
        errors.append(f"{key} must be a number; expected {expected}")
        return
    if port != expected:
        errors.append(f"{key} must be {expected} inside the Compose network (got {port})")


def _check_external_port(values: dict[str, str], key: str, errors: list[str]) -> None:
    value = values.get(key)
    if value is None or not value.strip():
        return
    try:
        port = int(value)
    except ValueError:
        errors.append(f"{key} must be a number between 1 and 65535")
        return
    if not 1 <= port <= 65535:
        errors.append(f"{key} must be between 1 and 65535")


def validate_env(values: dict[str, str], *, production: bool = False) -> list[str]:
    """Return human-readable validation errors without exposing secret values."""

    errors: list[str] = []
    for key in REQUIRED_CREDENTIALS:
        if _is_placeholder(values.get(key)):
            errors.append(f"{key} must be set to a non-placeholder secret")
        elif production and values[key].strip().casefold() == "infini_rag_flow":
            errors.append(f"{key} must not use the development default in production")

    for key, expected in INTERNAL_PORTS.items():
        _check_port(values, key, expected, errors)

    for key in EXTERNAL_PORTS:
        _check_external_port(values, key, errors)

    es_external = values.get("EXPOSE_ES_PORT")
    if es_external and es_external.strip() == str(INTERNAL_PORTS["ES_PORT"]):
        errors.append("EXPOSE_ES_PORT must be distinct from the internal ES_PORT=9200")

    if values.get("ENABLE_MCP_SERVER", "false").strip().casefold() == "true":
        if values.get("MCP_MODE", "host").strip().casefold() == "self-host" and _is_placeholder(
            values.get("MCP_HOST_API_KEY")
        ):
            errors.append("MCP_HOST_API_KEY is required when self-host MCP is enabled")

    if production and values.get("BACKEND_BIND_ADDRESS", "127.0.0.1").strip() in {
        "0.0.0.0",
        "::",
    }:
        errors.append("BACKEND_BIND_ADDRESS must not be public in production")

    return errors


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Validate RAGFlow Compose environment variables")
    parser.add_argument(
        "--env-file",
        default=".env.local",
        type=Path,
        help="path to a .env file (default: .env.local)",
    )
    parser.add_argument(
        "--production",
        action="store_true",
        help="apply production checks, including rejecting development default passwords",
    )
    args = parser.parse_args(argv)

    try:
        values = load_env_file(args.env_file)
    except FileNotFoundError:
        print(f"Environment file not found: {args.env_file}", file=sys.stderr)
        return 2
    except (OSError, ValueError) as exc:
        print(str(exc), file=sys.stderr)
        return 2

    errors = validate_env(values, production=args.production)
    if errors:
        print(f"Environment validation failed for {args.env_file}:", file=sys.stderr)
        for error in errors:
            print(f"- {error}", file=sys.stderr)
        return 1

    print(f"Environment validation passed for {args.env_file} (secrets redacted).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
