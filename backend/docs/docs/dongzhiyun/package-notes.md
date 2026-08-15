# 东之韵镜像说明

- 上游基础版本：RAGFlow v0.26.4。
- 前端镜像：`dongzhiyun-frontend:dev84`，由 `frontend/Dockerfile` 独立构建。
- 后端镜像：`dongzhiyun-backend:dev84`，由 `backend/Dockerfile` 独立构建。
- 后端保留 MinerU 云端解析及 DeepDOC 回退能力。
- Compose 默认使用 Python API 模式，不启动 Go/Hybrid 或 GPU 应用服务。

真实 `.env`、MinerU Token、LLM Key、数据库密码和数据卷不随镜像或 Git 分发。
