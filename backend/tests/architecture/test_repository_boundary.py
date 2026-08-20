from pathlib import Path
import unittest


ROOT = Path(__file__).resolve().parents[2]


class RepositoryBoundaryTest(unittest.TestCase):
    def test_frontend_runtime_is_not_embedded(self) -> None:
        self.assertFalse((ROOT / "frontend").exists())
        self.assertFalse((ROOT / "web").exists())
        self.assertFalse((ROOT / "package.json").exists())
        self.assertFalse((ROOT / "nginx").exists())

    def test_backend_image_has_only_backend_ports(self) -> None:
        dockerfile = (ROOT / "Dockerfile").read_text(encoding="utf-8")
        self.assertIn("EXPOSE 9380 9381 9382", dockerfile)
        self.assertNotIn("COPY frontend", dockerfile)
        self.assertNotIn("COPY web", dockerfile)
        self.assertIn("rm -f /usr/bin/node /usr/bin/npm", dockerfile)

    def test_runtime_configuration_is_environment_driven(self) -> None:
        template = (ROOT / "config" / "service_conf.yaml.template").read_text(
            encoding="utf-8"
        )
        for variable in (
            "ES_HOST",
            "ES_PORT",
            "MYSQL_HOST",
            "MYSQL_PORT",
            "MINIO_HOST",
            "MINIO_PORT",
            "REDIS_HOST",
            "REDIS_PORT",
        ):
            self.assertIn(variable, template)


if __name__ == "__main__":
    unittest.main()
