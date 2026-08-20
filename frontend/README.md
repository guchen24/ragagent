# 东之韵前端

东之韵前端是一个独立的 React/Vite 仓库。生产镜像只包含 Nginx 和构建后的静态资源，同时作为浏览器访问后端 API 的同源网关。

对应后端仓库：https://github.com/guchen24/dongzhiyun-backend

## 架构边界

- 本仓库只负责浏览器 UI、静态资源和 Nginx API 反向代理。
- 浏览器继续使用相对路径 /api 与 /v1，不写入后端容器地址。
- /api/v1/admin 转发到后端管理端口 9381。
- /api 与 /v1 转发到后端业务端口 9380。
- Node.js 只用于构建，不进入生产运行镜像。
- 本仓库不包含后端源码、数据库配置或基础设施编排。

## 本地开发

要求 Node.js 20。后端默认监听 127.0.0.1:9380 和 127.0.0.1:9381。

    npm ci
    npm run dev

质量检查：

    npm run format:check
    npm run lint
    npm run type-check
    npm test -- --runInBand

## 构建镜像

    docker build --build-arg APP_VERSION=1.0.0 -t dongzhiyun-frontend:1.0.0 .

正式镜像由 GitHub Actions 发布到：

    ghcr.io/guchen24/dongzhiyun-frontend:<版本>

## 独立启动

后端和前端使用同一个用户自定义网络，但由两个仓库各自的脚本独立启动。先启动后端，再在本仓库执行：

PowerShell：

    ./scripts/run.ps1 -Image ghcr.io/guchen24/dongzhiyun-frontend:1.0.0

Bash：

    IMAGE=ghcr.io/guchen24/dongzhiyun-frontend:1.0.0 ./scripts/run.sh

默认入口为 http://localhost/。生产环境只应发布前端的 80/443；后端端口保持在 Docker 网络内。

## 运行时配置

镜像启动时读取以下变量并生成 Nginx 配置，因此更换后端地址不需要重新构建前端：

| 变量 | 默认值 |
| --- | --- |
| BACKEND_API_URL | http://backend:9380 |
| BACKEND_ADMIN_URL | http://backend:9381 |

## 版本兼容

前端与后端独立发布。当前前端 API 合约版本为 v1，兼容关系以后端仓库 deploy/releases/compatibility.yaml 为准。生产部署应固定镜像摘要，而不是只使用 latest。

安全漏洞请按 SECURITY.md 的私密流程报告。许可证和上游归属见 LICENSE 与 NOTICE。
