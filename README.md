# 东之韵

东之韵是面向本地部署的知识库问答、文档解析和智能体应用平台。本仓库采用 `backend`、`frontend`、`docker` 三目录组织，保留现有业务能力，并包含东之韵工作台 UI、MinerU 云端解析增强和 Docker 稳定部署配置。

## 快速启动

```powershell
cd docker\compose
copy .env.example .env
docker compose -f docker-compose-base.yml -f docker-compose.yml up -d
```

启动后访问：

```text
http://localhost/
```

默认本地账号：

```text
admin@ragflow.io / admin
```

## 目录结构

- `frontend/`：React + Vite 前端。顶层保留 `src`、`public`、`config`、`index.html` 和包入口文件。
- `backend/`：后端与协作资料。包含 `python`、`go`、`tests`、`tools`、`docs`、`config`。
- `docker/`：容器部署入口。包含 `compose`、`images`、`nginx`、`scripts`、`config`。

## 协作入口

- 架构边界：[backend/docs/docs/dongzhiyun/architecture.md](backend/docs/docs/dongzhiyun/architecture.md)
- 定制改动：[backend/docs/docs/dongzhiyun/customizations.md](backend/docs/docs/dongzhiyun/customizations.md)
- 部署说明：[backend/docs/docs/dongzhiyun/deployment.md](backend/docs/docs/dongzhiyun/deployment.md)
- 打包说明：[backend/docs/docs/dongzhiyun/package-notes.md](backend/docs/docs/dongzhiyun/package-notes.md)

## 提交规则

- 不提交真实 `docker/compose/.env`、API Key、JWT、数据库数据卷或运行日志。
- 使用 `docker/compose/.env.example` 作为配置模板。
- 修改前端品牌、文案或主题时，优先改用户可见文案和主题变量，不随意重命名内部类型、组件和协议字段。
- 大改前先创建功能分支；移动文件使用 `git mv`，便于保留历史。

## 开源合规

本仓库包含基于 Apache License 2.0 开源项目的修改分发。必要的许可证、版权声明和修改说明保留在 `LICENSE`、`NOTICE` 以及相关源码文件中。
