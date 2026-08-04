# 东之韵

东之韵是面向本地部署的知识库问答、文档解析和智能体应用平台。本仓库保留 RAGFlow 原有大型单仓运行结构，并在此基础上加入东之韵工作台界面、MinerU 云端解析增强和 Docker 稳定部署配置。

## 快速启动

```powershell
cd docker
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

## 代码边界

- `web/`：React + Vite 前端，包含东之韵工作台 UI、主题和用户可见文案。
- `api/`、`rag/`、`deepdoc/`、`agent/`、`common/`：Python 后端、RAG 流程、文档解析和智能体能力。
- `internal/`、`cmd/`、`mcp/`：Go 服务、命令入口和 MCP 相关组件。
- `docker/`、`helm/`：本地 Docker 部署和 Kubernetes/Helm 部署配置。
- `docs/dongzhiyun/`：本仓库定制说明、部署说明和协作边界。
- `docs/upstream-readmes/`：保留的上游多语言 README。

## 协作入口

- 架构边界：[docs/dongzhiyun/architecture.md](docs/dongzhiyun/architecture.md)
- 定制改动：[docs/dongzhiyun/customizations.md](docs/dongzhiyun/customizations.md)
- 部署说明：[docs/dongzhiyun/deployment.md](docs/dongzhiyun/deployment.md)
- 打包说明：[docs/dongzhiyun/package-notes.md](docs/dongzhiyun/package-notes.md)

## 提交规则

- 不提交真实 `docker/.env`、API Key、JWT、数据库数据卷或运行日志。
- 使用 `docker/.env.example` 作为配置模板。
- 修改前端品牌、文案或主题时，优先改用户可见文案和主题变量，不随意重命名内部类型、组件和协议字段。
- 大改前先创建功能分支；移动文件使用 `git mv`，便于保留历史。

## 开源合规

本仓库包含基于 Apache License 2.0 开源项目的修改分发。必要的许可证、版权声明和修改说明保留在 `LICENSE`、`NOTICE` 以及相关源码文件中。
