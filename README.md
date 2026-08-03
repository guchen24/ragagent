# 东之韵

东之韵是面向本地部署的知识库问答、文档解析和智能体应用平台。本仓库包含前端界面、后端服务、Docker 部署配置，以及已接入的 MinerU 解析增强补丁。

## 主要能力

- 知识库管理、文档切分、混合检索与问答。
- 聊天助手、搜索应用、智能体工作流和文件管理。
- Docker 一键部署，默认使用本地稳定镜像 `ragflow-mineru-stable:v0.26.4`。
- MinerU 云端解析优先，异常时回退到 DeepDOC，保证解析流程稳定。

## 快速启动

```powershell
cd docker
copy .env.example .env
docker compose -f docker-compose.yml up -d
```

启动后访问：

```text
http://localhost/
```

默认本地账号：

```text
admin@ragflow.io / admin
```

## 协作说明

- 不提交真实 `docker/.env`、API Key、JWT、数据库数据卷或运行日志。
- 使用 `docker/.env.example` 作为配置模板。
- 修改前端品牌、文案或主题时，优先改用户可见文案和主题变量，不随意重命名内部类型、组件和协议字段。

## 开源合规

本仓库包含基于 Apache License 2.0 开源项目的修改分发。必要的许可证、版权声明和修改说明保留在 `LICENSE`、`NOTICE` 以及相关源码文件中。
