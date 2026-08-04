# Docker 部署

`docker/` 是东之韵本地容器部署入口。Compose 文件集中在 `docker/compose/`，镜像构建文件集中在 `docker/images/`，运行脚本集中在 `docker/scripts/`。

## 目录

- `compose/`：`docker-compose-base.yml`、`docker-compose.yml`、平台差异 compose 文件和 `.env.example`。
- `images/`：主镜像、MinerU 稳定镜像、DeepDOC 镜像等 Dockerfile。
- `nginx/`：前端静态资源和 API 代理配置。
- `scripts/`：容器入口、数据库初始化和迁移脚本。
- `config/`：服务配置模板、Infinity、OceanBase、Helm 配置。

## 快速启动

```powershell
cd docker\compose
copy .env.example .env
docker compose -f docker-compose-base.yml -f docker-compose.yml up -d
```

访问：

```text
http://localhost/
```

健康检查：

```powershell
Invoke-WebRequest http://localhost/api/v1/system/ping
```

正常返回：

```text
pong
```

## 构建主镜像

从仓库根目录执行：

```powershell
docker build -f docker/images/Dockerfile -t ragagent:dev84 .
```

主镜像构建上下文仍是仓库根目录。Dockerfile 会从 `frontend/` 构建前端静态资源，并复制 `backend/python/` 的 Python 代码到容器内兼容路径。

## 构建 MinerU 稳定补丁镜像

从仓库根目录执行：

```powershell
docker build -f docker/images/Dockerfile.mineru-stable -t ragflow-mineru-stable:v0.26.4 .
```

该镜像只覆盖 MinerU 解析和 OCR 相关补丁文件：

- `backend/python/deepdoc/parser/mineru_parser.py`
- `backend/python/rag/llm/ocr_model.py`

## 配置规则

- 本地真实配置文件是 `docker/compose/.env`，不要提交。
- 模板文件是 `docker/compose/.env.example`。
- MinerU token、LLM Key、JWT、数据库密码等敏感值只写入本地配置或管理页面。
- 运行日志、数据库数据卷、对象存储数据和向量库数据不进入 Git。

## Compose 校验

从仓库根目录执行：

```powershell
docker compose -f docker/compose/docker-compose-base.yml -f docker/compose/docker-compose.yml config
```

如果从 `docker/compose` 目录执行，可使用：

```powershell
docker compose -f docker-compose-base.yml -f docker-compose.yml config
```
