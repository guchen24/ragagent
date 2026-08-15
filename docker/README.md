# Docker 部署

应用层由两个独立镜像组成：

- `frontend/Dockerfile`：Node 20 构建 React/Vite，Nginx 提供静态页面和同源 API 代理。
- `backend/Dockerfile`：Quart API、Admin、任务执行器、数据同步和可选 MCP。

## 本地完整部署

```powershell
cd docker\compose
Copy-Item .env.local.example .env
docker compose -f docker-compose.local.yml -f docker-compose.yml config
docker compose -f docker-compose.local.yml -f docker-compose.yml up -d --build
```

## 外部基础设施

填写外部 MySQL、Redis、MinIO 和 Elasticsearch 地址后运行：

```powershell
cd docker\compose
Copy-Item .env.external.example .env
docker compose -f docker-compose.yml up -d --build
```

只部署单个应用容器时，可以分别执行：

```powershell
docker compose -f docker-compose.yml up -d --build backend
docker compose -f docker-compose.yml up -d --build frontend
```

前端健康检查为 `/healthz`，后端健康检查为 `/api/v1/system/ping`。前端通过 `BACKEND_API_URL` 和 `BACKEND_ADMIN_URL` 代理后端，不把 API 地址写入 JavaScript 构建产物。

本地模式共启动 frontend、backend、MySQL、Redis、MinIO 和 Elasticsearch 六个容器。`ENABLE_MCP_SERVER=true` 可额外在 backend 内启用 9382 MCP 进程；默认 `MCP_MODE=host`，单租户模式必须同时提供 `MCP_HOST_API_KEY`。
