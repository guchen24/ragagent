# 东之韵后端

东之韵后端是一个独立仓库，提供业务 API、管理 API、数据同步、任务执行器以及可选 MCP 服务。镜像不包含 Node.js、Nginx 或前端静态资源。

对应前端仓库：https://github.com/guchen24/dongzhiyun-frontend

## 服务边界

| 端口 | 用途 | 默认暴露策略 |
| --- | --- | --- |
| 9380 | 业务 API | 仅 Docker 内网 |
| 9381 | 管理 API | 仅 Docker 内网 |
| 9382 | 可选 MCP | 默认关闭，仅 Docker 内网 |

生产依赖 Elasticsearch、MySQL、MinIO 和 Redis/Valkey。生产环境应使用外部托管服务或独立维护的基础设施，不应直接公开这些依赖端口。

## 构建镜像

    docker build --build-arg APP_VERSION=1.0.0 -t dongzhiyun-backend:1.0.0 .

正式镜像由 GitHub Actions 发布到：

    ghcr.io/guchen24/dongzhiyun-backend:<版本>

## 配置

复制示例文件并替换所有 change-me：

    Copy-Item deploy/.env.example deploy/.env

Linux/macOS：

    cp deploy/.env.example deploy/.env

真实密码不得提交到 Git。生产环境应使用 Secret 管理，并把 ES_HOST、MYSQL_HOST、MINIO_HOST、REDIS_HOST 指向外部服务。

## 独立启动

生产或已有外部基础设施时：

PowerShell：

    ./scripts/run.ps1 -Image ghcr.io/guchen24/dongzhiyun-backend:1.0.0

Bash：

    IMAGE=ghcr.io/guchen24/dongzhiyun-backend:1.0.0 ./scripts/run.sh

默认不会把 9380-9382 发布到宿主机。仅本地调试时使用 PowerShell 的 -PublishPorts，或 Bash 的 PUBLISH_PORTS=true。

## 可选本地基础设施

本地联调可独立启动四个基础设施容器；这不是生产部署方案，也不使用 Docker Compose。

PowerShell：

    ./scripts/run-local-infra.ps1

Bash：

    ./scripts/run-local-infra.sh

脚本创建并复用 dongzhiyun-net 网络及四个命名卷。停止脚本只删除基础设施容器，不删除卷：

    ./scripts/stop-local-infra.ps1

启动顺序为：本地基础设施（如需要）→ 后端镜像 → 前端镜像。

## 健康检查

后端容器健康检查：

    http://127.0.0.1:9380/api/v1/system/ping

本地发布端口后可执行：

    curl http://127.0.0.1:9380/api/v1/system/ping

## 版本与兼容

前后端独立版本化。API 合约版本和已验证组合见 deploy/releases/compatibility.yaml。生产发布应记录两个镜像的完整摘要，并使用 deploy/releases/production.example.env 作为发布清单模板。

本次拆分不修改现有公开 API、数据结构、认证行为或 MCP 协议。许可证和上游归属见 LICENSE 与 NOTICE；漏洞报告流程见 SECURITY.md。
