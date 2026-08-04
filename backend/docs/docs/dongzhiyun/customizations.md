# 东之韵定制改动

本文档记录本仓库相对上游 RAGFlow 的主要定制方向，方便协作者判断哪些代码是本地业务重点。

## 前端界面

- 用户可见品牌统一为“东之韵”。
- 工作台 UI 改为侧边导航、顶部栏和白卡内容区的管理台结构。
- 主题色以墨青、暖金、灰白背景和墨黑文字为主，区别于上游默认视觉。
- 内部技术符号暂不大规模重命名，例如历史组件名、CSS 类名、协议字段等，避免无收益的大范围风险。

## MinerU 解析增强

- 接入 MinerU 云端解析，适用于 PDF、复杂版式文档和含图表资料。
- MinerU 失败时回退 DeepDOC，保证解析流程尽量不中断。
- 相关重点文件：
  - `backend/python/deepdoc/parser/mineru_parser.py`
  - `backend/python/rag/llm/ocr_model.py`
  - `docker/images/Dockerfile.mineru-stable`
  - `backend/python/conf/models/mineru.json`
  - `backend/python/conf/models/mineru_local.json`

## RAG 和检索兼容

- 已增强 rerank、ES fusion、数据集过滤等兼容逻辑。
- 检索和问答效果相关改动优先检查 `backend/python/rag/`、`backend/python/api/` 和 `backend/python/deepdoc/`。
- 前端报错展示应尽量转为“原因 + 建议处理方式”，避免直接暴露长堆栈给普通用户。

## 协作约定

- UI 改动优先保证页面可打开、移动端不遮挡、核心路由不空白。
- 解析改动必须覆盖 MinerU 成功、MinerU 失败回退、普通 DeepDOC 三类路径。
- 涉及 token、API Key、数据库密码的配置只写入本地 `.env` 或管理页面，不进入 Git。
- 修改 Docker 镜像名或启动方式时，同步更新 `README.md`、`docker/README.md` 和 `backend/docs/docs/dongzhiyun/deployment.md`。
