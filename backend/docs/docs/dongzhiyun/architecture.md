# 东之韵架构边界

## 应用边界

| 目录 | 职责 |
| --- | --- |
| `frontend/` | React/Vite 应用、前端 Dockerfile、Nginx 静态服务和 API 代理 |
| `backend/` | Quart API、管理服务、RAG/解析、任务执行器、MCP和后端 Dockerfile |
| `docker/compose/` | 前后端编排、本地基础设施和环境变量示例 |

前端和后端使用各自目录作为 Docker build context，不在镜像构建阶段读取对方源码。浏览器只访问前端；Nginx 将 `/api`、`/v1` 转发到后端服务。

## 数据链路

1. 前端调用后端 API 上传文件。
2. 后端将元数据写入 MySQL、文件写入 MinIO、任务写入 Redis。
3. 后端任务执行器通过 MinerU/DeepDOC 解析、切片并生成向量。
4. 文档块写入 Elasticsearch，问答时检索并交给模型生成带引用的结果。

前端无持久卷；后端仅持久化日志；业务数据卷归基础设施服务所有。
