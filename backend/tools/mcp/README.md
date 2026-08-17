# Dongzhiyun MCP

This directory contains the local read-only MCP service used by Codex.

## Tools

- `dongzhiyun_system_ping`: checks the local API process without authentication.
- `dongzhiyun_list_knowledge_bases`: lists knowledge bases available to `RAGFLOW_API_KEY`.
- `dongzhiyun_retrieve`: searches knowledge-base chunks with bounded parameters.
- `dongzhiyun://server-info`: exposes non-sensitive connection metadata.

## 参数与返回结构

完整的参数注释和 Python 类型契约位于
`backend/tools/mcp/dongzhiyun_server.py` 的 `ErrorResponse`、
`KnowledgeBaseRecord`、`KnowledgeBaseListResponse`、`RetrievedChunk`、
`RetrievalResponse` 类型定义以及三个工具函数的 docstring 中。

### `dongzhiyun_retrieve` 输入参数

| 参数 | 类型 | 默认值 | 作用 |
| --- | --- | --- | --- |
| `question` | `str` | 无，必填 | 自然语言检索问题，不能为空，最长 8192 字符。 |
| `dataset_ids` | `list[str] \| None` | `None` | 限定知识库 ID，最多 200 个；`None` 会转为空列表。 |
| `document_ids` | `list[str] \| None` | `None` | 限定文档 ID，最多 200 个；`None` 会转为空列表。 |
| `top_k` | `int` | `10` | 最多返回的相关切片数，允许范围为 1-100。 |
| `similarity_threshold` | `float` | `0.2` | 相似度过滤阈值，允许范围为 0-1。 |
| `vector_similarity_weight` | `float` | `0.3` | 向量相似度权重，允许范围为 0-1。 |
| `keyword` | `bool` | `false` | 是否启用关键词检索。 |

`top_k: int = 10` 的具体位置有两处：

1. 工具参数定义：`dongzhiyun_retrieve()` 函数签名中的 `top_k` 参数。
2. 下游请求构造：同一函数的 `payload["top_k"] = top_k`，该字段实际发送到 `/api/v1/retrieval`。

同时，`payload["page_size"] = min(top_k, MAX_PAGE_SIZE)`，因此 `top_k` 也会限制上游单页返回数量。

### `dongzhiyun_retrieve` 返回结构

```json
{
  "chunks": [
    {
      "content": "切片正文",
      "content_ltks": "分词后的切片正文",
      "dataset_id": "知识库 ID",
      "doc_type_kwd": "文档类型",
      "document_id": "文档 ID",
      "document_keyword": "文档名称",
      "id": "切片 ID",
      "image_id": "图片 ID 或空字符串",
      "important_keywords": [],
      "mom_id": "父切片 ID 或空字符串",
      "positions": [[0, 0, 0, 0, 0]],
      "row_id": null,
      "similarity": 0.0,
      "tag_kwd": [],
      "term_similarity": 0.0,
      "vector_similarity": 0.0
    }
  ],
  "doc_aggs": [
    {
      "count": 0,
      "doc_id": "文档 ID",
      "doc_name": "文档名称"
    }
  ],
  "total": 0
}
```

返回字段含义：

- `chunks`：`list[object]`，按相关性排序的检索切片，默认空列表。
- `content`：`str`，供 Agent 阅读的正文，可能包含 HTML 表格。
- `content_ltks`：`str`，检索预处理或分词文本。
- `dataset_id`：`str`，来源知识库 ID。
- `document_id` / `document_keyword`：`str`，来源文档 ID 和名称。
- `id`：`str`，当前切片 ID。
- `positions`：`list[list[int | float]]`，原文位置坐标，默认空列表。
- `similarity`：`float`，综合相似度。
- `term_similarity`：`float`，关键词相似度。
- `vector_similarity`：`float`，向量相似度。
- `doc_aggs`：`list[object]`，按文档聚合的命中统计，默认空列表。
- `total`：`int`，检索命中的切片总数，默认 0。

### `dongzhiyun_list_knowledge_bases` 返回结构

```json
{
  "items": [
    {
      "id": "知识库 ID",
      "name": "知识库名称",
      "status": "知识库状态",
      "document_count": 0,
      "chunk_count": 0,
      "token_num": 0,
      "chunk_method": "切分方式",
      "embedding_model": "向量模型",
      "parser_config": {}
    }
  ],
  "total": 0,
  "page": 1,
  "page_size": 30
}
```

`items` 中还会保留 RAGFlow 返回的任务 ID、创建更新时间、租户信息、解析配置、相似度阈值和向量权重等字段，具体字段及类型见 `KnowledgeBaseRecord` 和 `ParserConfig`。

### 统一错误返回结构

```json
{
  "ok": false,
  "error_code": "RETRIEVAL_FAILED",
  "message": "错误原因",
  "next_step": "建议的处理方式"
}
```

注意：上游 HTTP 状态码会被转换到 `message`，当前 MCP 业务错误通过 `ok: false` 表示；Agent 不应只检查 MCP 层的 `isError`。

## Codex configuration

Codex loads MCP servers from `C:\Users\Administrator\.codex\config.toml`. The local
configuration entry uses `uv run --script`, so the MCP SDK is installed in uv's
cache and no Python package directory is added to this repository:

```toml
[mcp_servers.dongzhiyun]
command = 'C:\Users\Administrator\.local\bin\uv.exe'
args = ['run', '--script', 'C:\rf84\backend\tools\mcp\dongzhiyun_server.py']
startup_timeout_sec = 120
tool_timeout_sec = 45
enabled = true
default_tools_approval_mode = 'auto'

env_vars = ['RAGFLOW_API_KEY']

[mcp_servers.dongzhiyun.env]
DONGZHIYUN_BASE_URL = 'http://localhost:9380'
```

On this Windows machine, `C:\rf84` is an ASCII junction to the current
`dev84` checkout. It avoids a known Unicode-path issue when `uv` starts a
stdio child process. On another machine, update only the `args` script path in
`config.toml`.

Set `RAGFLOW_API_KEY` in the environment that launches Codex before using the
authenticated tools. Do not put the key in Git or this file. After changing
Codex configuration, restart the Codex desktop app or start a new Codex CLI
session so the MCP process is loaded.
