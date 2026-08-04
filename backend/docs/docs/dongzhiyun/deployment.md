# 东之韵部署说明

本地部署默认使用 Docker。接收方 clone 仓库后，应先按 `.env.example` 生成自己的本地配置。

## Docker 启动

```powershell
cd docker\compose
copy .env.example .env
docker compose -f docker-compose-base.yml -f docker-compose.yml up -d
```

访问地址：

```text
http://localhost/
```

默认本地账号：

```text
admin@ragflow.io / admin
```

## 镜像约定

- 默认稳定镜像名：`ragflow-mineru-stable:v0.26.4`
- 本地构建文件：`docker/images/Dockerfile.mineru-stable`
- 主镜像构建文件：`docker/images/Dockerfile`
- 镜像名变更后，需要同步更新：
  - `docker/compose/.env.example`
  - `README.md`
  - `docker/README.md`
  - `backend/docs/docs/dongzhiyun/deployment.md`

## MinerU 配置

- MinerU token 不随仓库提供。
- 接收方需要在自己的本地配置或模型配置页面填写 token。
- 不要把 JWT、API Key、私钥或真实服务密码提交到 Git。

## 禁止提交

- `docker/compose/.env`
- `docker/compose/ragflow-logs/`
- 数据库、对象存储、向量库数据卷
- `frontend/node_modules/`
- `frontend/dist/`
- `__pycache__/`
- 临时压缩包、缓存和本地调试日志

## 健康检查

```powershell
Invoke-WebRequest http://localhost/api/v1/system/ping
```

正常返回：

```text
pong
```

如果 `docker compose` 校验失败，先运行：

```powershell
docker compose -f docker/compose/docker-compose-base.yml -f docker/compose/docker-compose.yml config
```

根据输出修复 Compose 配置后再启动。
