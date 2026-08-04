# 东之韵架构边界

本仓库采用中度分区整理：保留现有大型单仓结构，不强拆为新的 `frontend/` 和 `backend/` 顶层目录。这样可以减少 Docker 镜像、Python 导入路径、Go module、前端构建和上游同步的风险。

## 主要目录

| 目录 | 职责 | 协作注意事项 |
| --- | --- | --- |
| `web/` | React + Vite 前端应用 | 用户界面、主题、路由、组件和前端 API 调用集中在这里 |
| `api/` | Python Web API 与业务接口 | 不随意改接口入参/出参，改动后必须验证前端调用 |
| `rag/` | RAG 检索、问答、LLM 调用与编排 | 检索、rerank、fusion、模型调用相关改动优先在这里查 |
| `deepdoc/` | 文档解析、切分与 OCR 解析能力 | MinerU、DeepDOC 回退和解析稳定性改动集中在这里 |
| `agent/` | 智能体、工作流和插件能力 | 模板、节点、工具调用改动需要做聊天/智能体回归 |
| `common/` | Python 共享工具 | 跨模块依赖多，改动要保守 |
| `internal/`、`cmd/`、`mcp/` | Go 服务、命令入口和 MCP 组件 | 保持 Go module 路径稳定，避免移动目录破坏 import |
| `docker/` | 本地 Docker 启动配置 | `.env.example` 是模板，真实 `.env` 不提交 |
| `helm/` | Kubernetes/Helm 部署 | 仅部署环境需要时修改 |
| `docs/dongzhiyun/` | 东之韵定制说明 | 协作者先读这里，再改代码 |
| `docs/upstream-readmes/` | 上游多语言 README | 只做归档保留，避免根目录过载 |

## 当前运行链路

1. `docker/` 中的 compose 文件启动 MySQL、Elasticsearch、MinIO、Redis 和主应用容器。
2. 主应用容器内 Nginx 从 `/ragflow/web/dist` 提供前端静态资源。
3. Nginx 将 `/api` 请求代理到 Python 或 Go 后端，默认以 Python 后端为主。
4. 文档解析进入 `deepdoc/` 和 `rag/` 相关流程，MinerU 云端失败时回退 DeepDOC。

## 整理原则

- 不移动核心源码目录，优先用文档和 README 解释边界。
- 新增东之韵相关说明放入 `docs/dongzhiyun/`。
- 上游保留文档放入 `docs/upstream-readmes/`。
- 修改 UI 先从 `web/` 入手；修改解析优先查 `deepdoc/`；修改检索和模型调用优先查 `rag/`。
