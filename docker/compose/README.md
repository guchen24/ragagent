# 前后端分离 Compose 部署

本目录提供两种边界清晰的部署方式：

- `docker-compose.yml` 运行 `frontend` 和 `backend`。前端由 Nginx 提供静态资源，并代理 `/api/*`、`/v1/*` 和 `/api/v1/admin/*` 到后端。
- `docker-compose.local.yml` 通过 `include` 加入 Elasticsearch、MySQL、MinIO 和 Redis，适合本机联调。完整本地栈默认是 6 个运行容器，而不是两个 Docker Engine。

Compose 网络内使用固定的容器端口：ES `9200`、MySQL `3306`、MinIO `9000`、Redis `6379`。主机映射使用独立的 `EXPOSE_*` 变量，例如 `EXPOSE_ES_PORT=1200`，避免把外部端口误传给后端。

## 本地启动

在本目录执行：

```powershell
Copy-Item .env.local.example .env.local
# 编辑 .env.local，填写四个真实密码；不要把 .env.local 提交到 Git
python .\validate_env.py --env-file .env.local
docker compose --env-file .env.local -f docker-compose.local.yml -f docker-compose.yml config --services
docker compose --env-file .env.local -f docker-compose.local.yml -f docker-compose.yml up -d --build
```

如果要复用本机现有的 `docker_*` 命名卷，请保持 `COMPOSE_PROJECT_NAME=docker`，或显式使用 `-p docker`。不要为了切换项目名执行 `down -v`；项目名变化会让 Compose 看起来像是创建了一套空数据卷。

校验运行状态：

```powershell
docker compose -p docker -f docker-compose.local.yml -f docker-compose.yml ps
curl.exe -i http://localhost/healthz
curl.exe -i http://localhost/api/v1/system/ping
docker exec docker-frontend-1 wget -qO- --timeout=5 http://backend:9380/api/v1/system/ping
```

期望前端健康检查和 ping 返回 HTTP 200，6 个本地服务均为 `healthy`。后端入口脚本会在初始化前检查密码、打印不含密钥的依赖摘要，并对 Elasticsearch/OpenSearch 做带认证的 HTTP 检查；TCP 可连通但返回 401 时会直接提示凭据错误。

## 生产部署边界

生产环境使用 `.env.external.example` 作为模板，填入远程 Elasticsearch、MySQL、MinIO 和 Redis 地址后，使用主 Compose 文件：

```powershell
Copy-Item .env.external.example .env.external
# 编辑 .env.external，填写真实凭据和允许的 CORS 来源
python .\validate_env.py --env-file .env.external --production
docker compose --env-file .env.external -f docker-compose.yml config --services
docker compose --env-file .env.external -f docker-compose.yml up -d
```

主 Compose 文件只发布前端 80 端口；后端通过 `expose` 保留 9380、9381、9382 的 Compose 内部可达性，不把业务 API、管理 API 或 MCP 端口直接发布到主机。MCP 默认关闭；启用 self-host MCP 时，必须设置 `MCP_HOST_API_KEY` 并限制访问范围。正式环境还应在入口层配置 HTTPS、访问控制、日志采集和 Secret 管理。

## 旧部署迁移与孤儿容器

旧的 `docker-ragflow-cpu-1` 是历史单体部署留下的停止容器，不属于当前前后端分离栈。迁移时先确认当前 Compose 项目和卷：

```powershell
docker compose -p docker -f docker-compose.local.yml -f docker-compose.yml ps
docker volume ls --filter name=docker_
docker ps -a --filter name=docker-ragflow-cpu-1
```

确认不再需要旧容器后，可以清理孤儿容器，但不要删除命名卷：

```powershell
docker compose -p docker -f docker-compose.local.yml -f docker-compose.yml down --remove-orphans
```

不要追加 `-v`。`down --remove-orphans` 只处理该 Compose 项目识别到的容器，不应作为删除业务数据的命令；清理前仍应核对项目名和容器清单。

## 架构收益与取舍

前后端独立构建、发布和回滚，后端镜像不再携带 Node/Nginx Web 资源；Nginx 统一承接浏览器请求，浏览器不需要感知内部服务地址。Compose 服务名和命名卷分别提供稳定的内部寻址和容器重建后的数据保留，健康检查与 `restart: unless-stopped` 提供基础自动恢复能力。

相应取舍是需要维护两个镜像和一份代理配置，启动诊断依赖环境变量准确，生产环境必须额外管理 Secret、HTTPS、日志和指标。此次改造不新增或修改公开 API、数据结构和 MCP 协议。
