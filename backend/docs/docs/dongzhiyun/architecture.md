# 东之韵架构边界

本仓库采用顶层三目录结构：`backend`、`frontend`、`docker`。整理目标是让协作者一眼看清边界，同时不破坏原有 Python import、Go module、前端构建和 Docker 部署链路。

## 主要目录

| 目录 | 职责 | 协作注意事项 |
| --- | --- | --- |
| `frontend/` | React + Vite 前端应用 | 用户界面、主题、路由、组件和前端 API 调用集中在这里 |
| `backend/python/` | Python Web API、RAG、解析和智能体代码 | 容器内仍保持 `/ragflow/api`、`/ragflow/rag` 等兼容路径，降低运行风险 |
| `backend/go/` | Go 服务、命令入口和 MCP 组件 | Go module 保持在该目录下，构建和测试应从这里执行 |
| `backend/tests/` | Python 与 Go 测试入口 | 测试脚本已适配新路径 |
| `backend/tools/` | SDK、构建脚本、辅助工具 | 不放运行数据和缓存 |
| `backend/docs/` | 协作文档、上游文档归档、项目说明 | 东之韵说明放在 `backend/docs/docs/dongzhiyun/` |
| `docker/compose/` | Docker Compose 启动入口 | 本地 `.env` 不进入 Git |
| `docker/images/` | Dockerfile 和镜像构建入口 | 构建上下文仍使用仓库根目录 |
| `docker/config/` | 服务模板、Infinity、OceanBase、Helm 配置 | 只放模板和部署配置，不放数据卷 |
| `docker/nginx/` | Nginx 配置 | 静态资源目录为 `/ragflow/frontend/dist` |
| `docker/scripts/` | 容器启动和初始化脚本 | 脚本在镜像内复制到兼容位置运行 |

## 当前运行链路

1. 在 `docker/compose` 中启动 Compose，拉起 MySQL、Elasticsearch、MinIO、Redis、DeepDOC 和主应用容器。
2. 主应用镜像从 `frontend/` 构建静态资源，并在容器内通过 Nginx 从 `/ragflow/frontend/dist` 提供前端页面。
3. Python 代码源目录在仓库中位于 `backend/python/`，镜像内复制到原兼容路径，保持 `from api...`、`import rag`、`import deepdoc` 等 import 不变。
4. Go 代码位于 `backend/go/`，需要从该目录执行 `go test` 或构建。
5. 文档解析进入 `backend/python/deepdoc/` 和 `backend/python/rag/` 相关流程，MinerU 云端失败时回退 DeepDOC。

## 整理原则

- 顶层只保留三个主目录和少量入口/合规文件。
- 核心源码不压扁、不删能力；只把边界收拢到可维护的位置。
- 前端配置集中到 `frontend/config/`，源码和静态资源分别保留在 `frontend/src/`、`frontend/public/`。
- 后端 Python 和 Go 分开管理，避免两套构建体系互相干扰。
- 修改 UI 从 `frontend/` 入手；修改解析优先查 `backend/python/deepdoc/`；修改检索和模型调用优先查 `backend/python/rag/`。
