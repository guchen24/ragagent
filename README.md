# 东之韵

东之韵是面向本地部署的知识库问答、文档解析和智能体应用平台。应用层采用前后端分离部署：React/Vite 前端由独立 Nginx 容器提供，Quart/Python 后端在独立容器中运行 API、文档解析任务和数据同步。

## 本地启动

```powershell
cd docker\compose
Copy-Item .env.local.example .env
docker compose -f docker-compose.local.yml -f docker-compose.yml up -d --build
```

访问 `http://localhost/`，默认本地账号为 `admin@ragflow.io / admin`。

本地模式启动 `frontend`、`backend`、MySQL、Redis、MinIO 和 Elasticsearch 六个容器。真实 `.env`、API Key、密码和运行数据不得提交到 Git。

## 独立构建

```powershell
cd frontend
docker build -t dongzhiyun-frontend:dev84 .

cd ..\backend
docker build -t dongzhiyun-backend:dev84 .
```

## 目录

- `frontend/`：前端源码、独立 Dockerfile 和 Nginx 代理模板。
- `backend/`：Python/Go 后端源码、独立 Dockerfile、服务配置和进程管理。
- `docker/compose/`：应用编排、本地基础设施编排及环境变量示例。
- `backend/docs/docs/dongzhiyun/`：架构、定制和部署说明。

详细部署方式见 [部署说明](backend/docs/docs/dongzhiyun/deployment.md)。
