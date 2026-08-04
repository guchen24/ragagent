# 东之韵 MinerU Stable 协作说明

本仓库是用于多人协作的源码基线，采用 `backend`、`frontend`、`docker` 三目录结构。

## 基础信息

- 上游基础版本：`infiniflow/ragflow` v0.26.4 时期源码
- 上游基础镜像：`infiniflow/ragflow:v0.26.4`
- 本地稳定镜像名：`ragflow-mineru-stable:v0.26.4`
- Docker 启动目录：`docker/compose`

## 已包含的本地改动

- MinerU 云端解析接入，并在 MinerU 不可用或结果下载失败时回退 DeepDOC。
- Docker 稳定镜像配置和 `docker/images/Dockerfile.mineru-stable`。
- 模型类型别名、rerank、Elasticsearch fusion 表达式等兼容修复。
- 用户可见界面品牌为“东之韵”，前端主题采用墨青、暖金、灰白背景和墨黑文字。
- 仓库目录整理为 `backend`、`frontend`、`docker` 三个主目录。

## 敏感配置

- 真实 `docker/compose/.env` 不进入 Git。
- 使用 `docker/compose/.env.example` 作为模板并在本地生成 `.env`。
- MinerU token/JWT、LLM API Key、数据库密码等凭据不随仓库提供，每位协作者自行配置。

## 常用启动

```powershell
cd docker\compose
copy .env.example .env
docker compose -f docker-compose-base.yml -f docker-compose.yml up -d
```
