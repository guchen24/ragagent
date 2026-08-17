from __future__ import annotations

import sys
import unittest
from pathlib import Path


sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from validate_env import validate_env  # noqa: E402


def valid_env() -> dict[str, str]:
    return {
        "ELASTIC_PASSWORD": "a-real-es-secret",
        "MYSQL_PASSWORD": "a-real-mysql-secret",
        "MINIO_PASSWORD": "a-real-minio-secret",
        "REDIS_PASSWORD": "a-real-redis-secret",
        "ES_PORT": "9200",
        "MYSQL_PORT": "3306",
        "MINIO_PORT": "9000",
        "REDIS_PORT": "6379",
        "EXPOSE_ES_PORT": "1200",
        "EXPOSE_MYSQL_PORT": "3306",
        "EXPOSE_MINIO_PORT": "9000",
        "EXPOSE_MINIO_CONSOLE_PORT": "9001",
        "EXPOSE_REDIS_PORT": "6379",
        "ENABLE_MCP_SERVER": "false",
    }


class ValidateEnvTests(unittest.TestCase):
    def test_valid_local_configuration(self) -> None:
        self.assertEqual(validate_env(valid_env()), [])

    def test_rejects_blank_or_placeholder_credentials(self) -> None:
        values = valid_env()
        values["MYSQL_PASSWORD"] = "replace-me"
        values["REDIS_PASSWORD"] = ""
        errors = validate_env(values)
        self.assertIn("MYSQL_PASSWORD must be set to a non-placeholder secret", errors)
        self.assertIn("REDIS_PASSWORD must be set to a non-placeholder secret", errors)

    def test_rejects_wrong_internal_port(self) -> None:
        values = valid_env()
        values["ES_PORT"] = "1200"
        errors = validate_env(values)
        self.assertTrue(any(error.startswith("ES_PORT must be 9200") for error in errors))

    def test_rejects_external_es_port_equal_to_internal_port(self) -> None:
        values = valid_env()
        values["EXPOSE_ES_PORT"] = "9200"
        self.assertIn(
            "EXPOSE_ES_PORT must be distinct from the internal ES_PORT=9200",
            validate_env(values),
        )

    def test_requires_key_for_self_host_mcp(self) -> None:
        values = valid_env()
        values.update(ENABLE_MCP_SERVER="true", MCP_MODE="self-host", MCP_HOST_API_KEY="replace-me")
        self.assertIn(
            "MCP_HOST_API_KEY is required when self-host MCP is enabled",
            validate_env(values),
        )

    def test_production_rejects_development_default(self) -> None:
        values = valid_env()
        values["ELASTIC_PASSWORD"] = "infini_rag_flow"
        self.assertTrue(
            any("ELASTIC_PASSWORD must not use the development default" in error for error in validate_env(values, production=True))
        )


if __name__ == "__main__":
    unittest.main()
