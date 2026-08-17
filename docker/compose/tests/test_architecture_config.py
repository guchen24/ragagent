import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[3]


class ArchitectureConfigTests(unittest.TestCase):
    def test_production_compose_keeps_backend_internal_only(self) -> None:
        compose = (ROOT / "docker" / "compose" / "docker-compose.yml").read_text(encoding="utf-8")
        backend, _frontend = compose.split("  frontend:", 1)
        self.assertIn('    expose:\n      - "9380"\n      - "9381"\n      - "9382"', backend)
        self.assertNotIn("    ports:", backend)

    def test_local_override_publishes_diagnostic_ports(self) -> None:
        compose = (ROOT / "docker" / "compose" / "docker-compose.local.yml").read_text(encoding="utf-8")
        self.assertIn("${BACKEND_BIND_ADDRESS:-127.0.0.1}:${BACKEND_HOST_PORT:-9380}:9380", compose)
        self.assertIn("${BACKEND_BIND_ADDRESS:-127.0.0.1}:${ADMIN_HOST_PORT:-9381}:9381", compose)
        self.assertIn("${BACKEND_BIND_ADDRESS:-127.0.0.1}:${MCP_HOST_PORT:-9382}:9382", compose)

    def test_dependency_host_ports_are_separate_from_container_ports(self) -> None:
        compose = (ROOT / "docker" / "compose" / "docker-compose-base.yml").read_text(encoding="utf-8")
        self.assertIn("${EXPOSE_ES_PORT:-1200}:9200", compose)
        self.assertIn("${EXPOSE_MYSQL_PORT:-3306}:3306", compose)
        self.assertIn("${EXPOSE_MINIO_PORT:-9000}:9000", compose)
        self.assertIn("${EXPOSE_MINIO_CONSOLE_PORT:-9001}:9001", compose)
        self.assertIn("${EXPOSE_REDIS_PORT:-6379}:6379", compose)

    def test_nginx_re_resolves_compose_backend_after_recreate(self) -> None:
        template = (ROOT / "frontend" / "nginx" / "default.conf.template").read_text(encoding="utf-8")
        self.assertIn("resolver 127.0.0.11 valid=10s ipv6=off;", template)
        self.assertIn("proxy_pass $backend_api_upstream;", template)
        self.assertIn("proxy_pass $backend_admin_upstream;", template)
        self.assertIn("location ~ ^/(api|v1)(/|$)", template)
        self.assertIn("location ^~ /api/v1/admin", template)


if __name__ == "__main__":
    unittest.main()
