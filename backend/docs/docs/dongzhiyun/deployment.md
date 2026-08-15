# 东之韵部署说明

## 架构

- 前端容器监听 80，提供 SPA、`/healthz` 和 API 反向代理。
- 后端容器监听 9380（API）、9381（Admin）和可选 9382（MCP）。
- 本地基础设施由 MySQL、Redis、MinIO 和 Elasticsearch 独立容器提供。

## 本地启动

```powershell
cd docker\compose
Copy-Item .env.local.example .env
docker compose -f docker-compose.local.yml -f docker-compose.yml up -d --build
```

首次构建应在启动完整服务栈之前完成。若 Docker Desktop 仅分配约 8 GB 内存，并且后端与 Elasticsearch 已在运行，重建前端前可先临时停止这两个高内存服务；构建完成后再启动。前端构建默认将 Node 堆限制为 4 GB，避免 Vite 编译导致 Docker 引擎 OOM/EOF。

访问 `http://localhost/`，默认账号为 `admin@ragflow.io / admin`。

## 外部基础设施

```powershell
cd docker\compose
Copy-Item .env.external.example .env
# 修改 .env 中的主机、账号和密码
docker compose -f docker-compose.yml up -d --build
```

## 健康检查

```powershell
Invoke-WebRequest http://localhost/healthz
Invoke-WebRequest http://localhost/api/v1/system/ping
```

## 主要环境变量

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `FRONTEND_PORT` | `80` | 前端宿主机端口 |
| `BACKEND_API_URL` | `http://backend:9380` | Nginx API 代理目标 |
| `BACKEND_ADMIN_URL` | `http://backend:9381` | Nginx Admin 代理目标 |
| `TASK_WORKERS` | `1` | 文档解析任务进程数 |
| `ENABLE_MCP_SERVER` | `false` | 是否启动 9382 MCP 服务 |
| `CORS_ALLOWED_ORIGINS` | `http://localhost` | 逗号分隔的允许来源白名单 |
| `EXPOSE_ES_PORT` | `1200` | 本地 Elasticsearch 宿主机端口；容器间固定使用 9200 |
| `NPM_REGISTRY` | `https://registry.npmjs.org` | 前端构建依赖源 |
| `NPM_VERSION` | `11.6.2` | 前端镜像内使用的 npm 版本 |
| `FRONTEND_NODE_MAX_OLD_SPACE_SIZE` | `4096` | Vite 构建的 Node 堆上限（MB）；低内存 Docker Desktop 不应设置为 8192 |

MCP 默认使用不需要预置密钥的 `MCP_MODE=host`。如需单租户模式，同时设置 `MCP_MODE=self-host` 和非空 `MCP_HOST_API_KEY`。

后端启动时会先渲染配置、等待依赖、初始化数据表并执行幂等迁移，然后由 Supervisor 启动 API、Admin、数据同步和任务进程。

后端直连端口默认只绑定 `127.0.0.1`；公网部署应由前端代理或受控负载均衡器访问。生产环境必须替换示例密码并设置准确的 `CORS_ALLOWED_ORIGINS`。

禁止提交 `.env`、日志、数据卷、模型密钥和外部服务凭据。
