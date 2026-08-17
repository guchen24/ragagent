"""Local stdio MCP server for the Dongzhiyun workspace.

The server is intentionally read-only. Codex starts it over stdio, while the
tools call the existing RAGFlow REST API over HTTP. Secrets stay outside the
repository in the RAGFLOW_API_KEY environment variable.
"""

# /// script
# requires-python = ">=3.13"
# dependencies = ["mcp>=1.28.1,<2.0.0"]
# ///

from __future__ import annotations

import json
import asyncio
import logging
import os
import sys
from typing import Any, TypedDict
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from mcp.server.fastmcp import FastMCP


DEFAULT_BASE_URL = "http://localhost:9380"
DEFAULT_TIMEOUT_SECONDS = 30
MAX_PAGE_SIZE = 100
MAX_QUERY_LENGTH = 8192
MAX_TOP_K = 100
MAX_ID_COUNT = 200


class ErrorResponse(TypedDict):
    """MCP 工具失败时返回的统一错误结构。"""

    ok: bool  # 类型：bool；默认：False；作用：标识本次工具业务是否成功。
    error_code: str  # 类型：str；默认：无；作用：稳定的机器可读错误码。
    message: str  # 类型：str；默认：无；作用：面向 Agent 的错误原因。
    next_step: str  # 类型：str；默认：无；作用：告诉 Agent 下一步如何处理。


class PingResponse(TypedDict, total=False):
    """dongzhiyun_system_ping 的成功或失败返回结构。"""

    ok: bool | None  # 类型：bool|null；默认：成功或失败响应中的布尔值。
    base_url: str | None  # 类型：str|null；默认：http://localhost:9380；作用：实际探测的 API 地址。
    response: Any  # 类型：Any；默认：无；作用：保留上游 ping 原始响应。
    error_code: str | None  # 类型：str|null；默认：失败时返回；作用：错误分类。
    message: str | None  # 类型：str|null；默认：失败时返回；作用：错误说明。
    next_step: str | None  # 类型：str|null；默认：失败时返回；作用：修复建议。


class ParserConfig(TypedDict, total=False):
    """知识库 parser_config 的字段契约；未配置项由 RAGFlow 决定默认值。"""

    auto_keywords: int  # 类型：int；默认：上游配置；作用：自动关键词数量开关或数量。
    auto_questions: int  # 类型：int；默认：上游配置；作用：自动问题生成开关或数量。
    built_in_metadata: list[Any]  # 类型：list；默认：[]；作用：内置元数据字段列表。
    children_delimiter: str  # 类型：str；默认：上游配置；作用：父子切片分隔符。
    chunk_token_num: int  # 类型：int；默认：上游配置；作用：单个切片的 Token 上限。
    delimiter: str  # 类型：str；默认：上游配置；作用：文本切分分隔符集合。
    enable_children: bool  # 类型：bool；默认：上游配置；作用：是否启用父子切片。
    enable_metadata: bool  # 类型：bool；默认：上游配置；作用：是否启用元数据提取。
    graphrag: dict[str, Any]  # 类型：object；默认：上游配置；作用：GraphRAG 配置。
    html4excel: bool  # 类型：bool；默认：上游配置；作用：是否以 HTML 方式处理 Excel。
    image_context_size: int  # 类型：int；默认：上游配置；作用：图像上下文窗口大小。
    image_table_context_window: int  # 类型：int；默认：上游配置；作用：图像表格上下文窗口大小。
    layout_recognize: str  # 类型：str；默认：上游配置；作用：版面识别引擎，例如 MinerU。
    llm_id: str  # 类型：str；默认：上游配置；作用：解析或总结使用的 LLM 标识。
    metadata: dict[str, Any]  # 类型：object；默认：{}；作用：自定义元数据 Schema。
    mineru_formula_enable: bool  # 类型：bool；默认：上游配置；作用：MinerU 是否解析公式。
    mineru_lang: str  # 类型：str；默认：上游配置；作用：MinerU 解析语言。
    mineru_parse_method: str  # 类型：str；默认：上游配置；作用：MinerU 解析模式。
    mineru_table_enable: bool  # 类型：bool；默认：上游配置；作用：MinerU 是否解析表格。
    overlapped_percent: int  # 类型：int；默认：上游配置；作用：相邻切片重叠比例。
    parent_child: dict[str, Any]  # 类型：object；默认：{}；作用：父子切片详细配置。
    raptor: dict[str, Any]  # 类型：object；默认：上游配置；作用：RAPTOR 层级摘要配置。
    table_context_size: int  # 类型：int；默认：上游配置；作用：表格上下文大小。
    toc_extraction: bool  # 类型：bool；默认：上游配置；作用：是否提取目录。
    topn_tags: int  # 类型：int；默认：上游配置；作用：返回或生成的标签数量。


class KnowledgeBaseRecord(TypedDict, total=False):
    """dongzhiyun_list_knowledge_bases.items 的单个知识库对象。"""

    artifact_task_finish_at: str | None  # 类型：str|null；默认：null；作用：制品任务完成时间。
    artifact_task_id: str | None  # 类型：str|null；默认：null；作用：制品任务 ID。
    avatar: str | None  # 类型：str|null；默认：null；作用：知识库头像。
    chunk_count: int  # 类型：int；默认：上游返回；作用：知识库切片数量。
    chunk_method: str  # 类型：str；默认：上游返回；作用：知识库切分方法。
    create_date: str  # 类型：str；默认：上游返回；作用：创建时间字符串。
    create_time: int  # 类型：int；默认：上游返回；作用：创建时间戳。
    created_by: str  # 类型：str；默认：上游返回；作用：创建者或租户标识。
    description: str  # 类型：str；默认：""；作用：知识库描述。
    document_count: int  # 类型：int；默认：上游返回；作用：文档数量。
    embedding_model: str  # 类型：str；默认：上游返回；作用：向量模型标识。
    graphrag_task_finish_at: str | None  # 类型：str|null；默认：null；作用：GraphRAG 任务完成时间。
    graphrag_task_id: str | None  # 类型：str|null；默认：null；作用：GraphRAG 任务 ID。
    id: str  # 类型：str；默认：上游返回；作用：知识库 ID，检索时传入 dataset_ids。
    language: str  # 类型：str；默认：上游返回；作用：知识库语言。
    mindmap_task_finish_at: str | None  # 类型：str|null；默认：null；作用：思维导图任务完成时间。
    mindmap_task_id: str | None  # 类型：str|null；默认：null；作用：思维导图任务 ID。
    name: str  # 类型：str；默认：上游返回；作用：知识库名称。
    nickname: str  # 类型：str；默认：上游返回；作用：所属用户昵称。
    pagerank: int  # 类型：int；默认：上游返回；作用：知识库排序辅助值。
    parser_config: ParserConfig  # 类型：object；默认：上游配置；作用：解析和切片配置。
    permission: str  # 类型：str；默认：上游返回；作用：访问权限范围。
    pipeline_id: str | None  # 类型：str|null；默认：null；作用：关联处理流程 ID。
    raptor_task_finish_at: str | None  # 类型：str|null；默认：null；作用：RAPTOR 任务完成时间。
    raptor_task_id: str | None  # 类型：str|null；默认：null；作用：RAPTOR 任务 ID。
    similarity_threshold: float  # 类型：float；默认：上游配置；作用：检索相似度阈值。
    skill_task_finish_at: str | None  # 类型：str|null；默认：null；作用：技能任务完成时间。
    skill_task_id: str | None  # 类型：str|null；默认：null；作用：技能任务 ID。
    status: str  # 类型：str；默认：上游返回；作用：知识库状态。
    tenant_avatar: str | None  # 类型：str|null；默认：null；作用：租户头像。
    tenant_embd_id: str | None  # 类型：str|null；默认：null；作用：租户向量配置 ID。
    tenant_id: str  # 类型：str；默认：上游返回；作用：租户 ID。
    token_num: int  # 类型：int；默认：上游返回；作用：知识库总 Token 数。
    update_date: str  # 类型：str；默认：上游返回；作用：更新时间字符串。
    update_time: int  # 类型：int；默认：上游返回；作用：更新时间戳。
    vector_similarity_weight: float  # 类型：float；默认：上游配置；作用：向量相似度权重。


class KnowledgeBaseListResponse(TypedDict, total=False):
    """dongzhiyun_list_knowledge_bases 的 MCP 返回结构。"""

    items: list[KnowledgeBaseRecord] | None  # 类型：list[object]|null；默认：成功时为列表。
    total: int | None  # 类型：int|null；默认：当前页数据长度或上游 total。
    page: int | None  # 类型：int|null；默认：1；作用：当前页码。
    page_size: int | None  # 类型：int|null；默认：30；作用：当前页大小。
    ok: bool | None  # 类型：bool|null；默认：失败时为 False；作用：错误响应标志。
    error_code: str | None  # 类型：str|null；默认：失败时返回；作用：错误分类。
    message: str | None  # 类型：str|null；默认：失败时返回；作用：错误说明。
    next_step: str | None  # 类型：str|null；默认：失败时返回；作用：修复建议。


class RetrievedChunk(TypedDict, total=False):
    """dongzhiyun_retrieve.chunks 的单个检索切片。"""

    content: str  # 类型：str；默认：上游返回；作用：可供 Agent 阅读的切片正文。
    content_ltks: str  # 类型：str；默认：""；作用：分词或检索预处理后的文本。
    dataset_id: str  # 类型：str；默认：上游返回；作用：所属知识库 ID。
    doc_type_kwd: str  # 类型：str；默认：""；作用：文档类型，例如 table。
    document_id: str  # 类型：str；默认：上游返回；作用：来源文档 ID。
    document_keyword: str  # 类型：str；默认：上游返回；作用：来源文档名称。
    id: str  # 类型：str；默认：上游返回；作用：切片 ID。
    image_id: str  # 类型：str；默认：""；作用：关联图片 ID。
    important_keywords: list[str]  # 类型：list[str]；默认：[]；作用：切片重要关键词。
    mom_id: str  # 类型：str；默认：""；作用：父切片或 MOM 关联 ID。
    positions: list[list[int | float]]  # 类型：list[list[number]]；默认：[]；作用：原文位置坐标。
    row_id: str | None  # 类型：str|null；默认：null；作用：表格行 ID。
    similarity: float  # 类型：float；默认：上游返回；作用：综合相似度分数。
    tag_kwd: list[str]  # 类型：list[str]；默认：[]；作用：切片标签关键词。
    term_similarity: float  # 类型：float；默认：上游返回；作用：关键词匹配相似度。
    vector_similarity: float  # 类型：float；默认：上游返回；作用：向量相似度。


class DocumentAggregation(TypedDict):
    """dongzhiyun_retrieve.doc_aggs 的单个文档聚合对象。"""

    count: int  # 类型：int；默认：上游返回；作用：该文档命中的切片数量。
    doc_id: str  # 类型：str；默认：上游返回；作用：文档 ID。
    doc_name: str  # 类型：str；默认：上游返回；作用：文档名称。


class RetrievalResponse(TypedDict, total=False):
    """dongzhiyun_retrieve 的 MCP 返回结构。"""

    chunks: list[RetrievedChunk] | None  # 类型：list[object]|null；默认：成功时为列表。
    doc_aggs: list[DocumentAggregation] | None  # 类型：list[object]|null；默认：成功时为列表。
    total: int | None  # 类型：int|null；默认：0；作用：符合检索条件的切片总数。
    ok: bool | None  # 类型：bool|null；默认：失败时为 False；作用：错误响应标志。
    error_code: str | None  # 类型：str|null；默认：失败时返回；作用：错误分类。
    message: str | None  # 类型：str|null；默认：失败时返回；作用：错误说明。
    next_step: str | None  # 类型：str|null；默认：失败时返回；作用：修复建议。

logging.basicConfig(stream=sys.stderr, level=os.environ.get("MCP_LOG_LEVEL", "INFO"))
logger = logging.getLogger("dongzhiyun-mcp")
mcp = FastMCP(
    "dongzhiyun",
    instructions=(
        "Dongzhiyun MCP is read-only. Use dongzhiyun_system_ping first when the local "
        "API may be unavailable. Authenticated tools require RAGFLOW_API_KEY and "
        "return bounded knowledge-base results; never request or expose secrets."
    ),
)


def _base_url() -> str:
    return os.environ.get("DONGZHIYUN_BASE_URL", DEFAULT_BASE_URL).rstrip("/")


def _api_key(required: bool = True) -> str:
    token = os.environ.get("RAGFLOW_API_KEY", "").strip()
    if required and not token:
        raise RuntimeError(
            "RAGFLOW_API_KEY is not configured. Set it in the Codex process environment "
            "before calling an authenticated Dongzhiyun tool."
        )
    return token


def _api_message(result: Any, fallback: str) -> str:
    if isinstance(result, dict):
        message = result.get("message") or result.get("error")
        if isinstance(message, str) and message.strip():
            return message.strip()
    return fallback


def _request(
    method: str,
    path: str,
    *,
    query: dict[str, Any] | None = None,
    payload: dict[str, Any] | None = None,
    auth_required: bool = True,
) -> Any:
    url = f"{_base_url()}{path}"
    if query:
        url = f"{url}?{urlencode(query, doseq=True)}"

    headers = {"Accept": "application/json", "User-Agent": "dongzhiyun-codex-mcp/1.0"}
    token = _api_key(required=auth_required)
    if token:
        headers["Authorization"] = f"Bearer {token}"
    body = None
    if payload is not None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        headers["Content-Type"] = "application/json"

    request = Request(url, data=body, headers=headers, method=method.upper())
    try:
        with urlopen(request, timeout=DEFAULT_TIMEOUT_SECONDS) as response:
            raw = response.read().decode("utf-8", errors="replace")
    except HTTPError as exc:
        if exc.code in {401, 403}:
            raise RuntimeError(
                f"Dongzhiyun API returned HTTP {exc.code}. Check RAGFLOW_API_KEY permissions."
            ) from exc
        if exc.code == 404:
            raise RuntimeError(f"Dongzhiyun API endpoint was not found: {path}") from exc
        if exc.code == 429:
            raise RuntimeError("Dongzhiyun API rate limit reached. Retry after a short delay.") from exc
        raise RuntimeError(
            f"Dongzhiyun API returned HTTP {exc.code}. Check the Docker service logs."
        ) from exc
    except URLError as exc:
        raise RuntimeError(f"Dongzhiyun API is unreachable at {_base_url()}: {exc.reason}") from exc
    except TimeoutError as exc:
        raise RuntimeError(f"Dongzhiyun API request timed out after {DEFAULT_TIMEOUT_SECONDS}s") from exc

    if not raw:
        return None
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        return raw


def _require_int(value: int, name: str, minimum: int, maximum: int) -> int:
    if isinstance(value, bool) or not isinstance(value, int) or not minimum <= value <= maximum:
        raise ValueError(f"{name} must be an integer between {minimum} and {maximum}.")
    return value


def _validate_id_list(value: list[str] | None, name: str) -> list[str]:
    if value is None:
        return []
    if not isinstance(value, list) or len(value) > MAX_ID_COUNT:
        raise ValueError(f"{name} must be a list containing at most {MAX_ID_COUNT} IDs.")
    if any(not isinstance(item, str) or not item.strip() for item in value):
        raise ValueError(f"{name} must contain non-empty string IDs only.")
    return [item.strip() for item in value]


def _error_result(code: str, message: str, hint: str) -> ErrorResponse:
    return {"ok": False, "error_code": code, "message": message, "next_step": hint}


@mcp.tool(
    name="dongzhiyun_system_ping",
    description="Check whether the Dongzhiyun/RAGFlow API process is reachable. This does not require an API key.",
    annotations={
        "title": "Check Dongzhiyun API",
        "readOnlyHint": True,
        "destructiveHint": False,
        "idempotentHint": True,
        "openWorldHint": False,
    },
)
async def dongzhiyun_system_ping() -> PingResponse:
    """检查东之韵 API 是否可访问。

    返回字段：
        ok (bool)：默认无；API 返回 pong 或等价结构时为 True。
        base_url (str)：默认 ``http://localhost:9380``；实际探测的 API 地址。
        response (Any)：默认无；保留上游 ping 的原始返回值。
        error_code/message/next_step：失败时返回，分别表示错误码、原因和处理建议。
    """
    try:
        result = await asyncio.to_thread(_request, "GET", "/api/v1/system/ping", auth_required=False)
        ok = result == "pong" or result == {"data": "pong"}
        return {"ok": ok, "base_url": _base_url(), "response": result}
    except RuntimeError as exc:
        logger.warning("Dongzhiyun ping failed: %s", exc)
        return _error_result("API_UNREACHABLE", str(exc), "Check Docker and retry dongzhiyun_system_ping.")


@mcp.tool(
    name="dongzhiyun_list_knowledge_bases",
    description="List knowledge bases accessible to the configured RAGFlow API key.",
    annotations={
        "title": "List Dongzhiyun Knowledge Bases",
        "readOnlyHint": True,
        "destructiveHint": False,
        "idempotentHint": True,
        "openWorldHint": False,
    },
)
async def dongzhiyun_list_knowledge_bases(
    page: int = 1,  # 类型：int；默认：1；作用：知识库列表页码，从 1 开始。
    page_size: int = 30,  # 类型：int；默认：30；作用：每页返回数量，范围 1-100。
    keyword: str = "",  # 类型：str；默认：""；作用：按知识库名称筛选，最多 256 字符。
) -> KnowledgeBaseListResponse:
    """分页列出当前 API Key 可访问的知识库。

    参数：
        page (int, 默认 1)：页码，最小 1，最大 1,000,000。
        page_size (int, 默认 30)：每页数量，最小 1，最大 100。
        keyword (str, 默认空字符串)：知识库名称筛选词，最多 256 字符；为空时不筛选。

    返回：
        items (list[KnowledgeBaseRecord])：知识库对象列表。
        total (int)：知识库数量；优先使用上游 total，否则使用当前页长度。
        page (int)：实际请求页码。
        page_size (int)：实际请求页大小。
        ok/error_code/message/next_step：请求失败时返回的统一错误字段。
    """
    _require_int(page, "page", 1, 1_000_000)
    _require_int(page_size, "page_size", 1, MAX_PAGE_SIZE)
    if not isinstance(keyword, str) or len(keyword) > 256:
        raise ValueError("keyword must be a string of at most 256 characters.")

    query: dict[str, Any] = {"page": page, "page_size": page_size}
    if keyword.strip():
        query["name"] = keyword.strip()
    try:
        result = await asyncio.to_thread(_request, "GET", "/api/v1/datasets", query=query)
    except RuntimeError as exc:
        logger.warning("Knowledge-base listing failed: %s", exc)
        return _error_result("KNOWLEDGE_BASE_LIST_FAILED", str(exc), "Check RAGFLOW_API_KEY and the API logs.")
    if not isinstance(result, dict) or result.get("code") != 0:
        return _error_result(
            "KNOWLEDGE_BASE_LIST_FAILED",
            _api_message(result, "Failed to list knowledge bases."),
            "Check RAGFLOW_API_KEY permissions and the requested page.",
        )
    data = result.get("data") or []
    return {"items": data, "total": result.get("total", len(data)), "page": page, "page_size": page_size}


@mcp.tool(
    name="dongzhiyun_retrieve",
    description="Search Dongzhiyun knowledge bases and return relevant chunks with document metadata.",
    annotations={
        "title": "Retrieve Dongzhiyun Knowledge",
        "readOnlyHint": True,
        "destructiveHint": False,
        "idempotentHint": True,
        "openWorldHint": False,
    },
)
async def dongzhiyun_retrieve(
    question: str,  # 类型：str；默认：无；作用：必填的自然语言检索问题。
    dataset_ids: list[str] | None = None,  # 类型：list[str]|None；默认：None；作用：限定知识库范围。
    document_ids: list[str] | None = None,  # 类型：list[str]|None；默认：None；作用：限定文档范围。
    top_k: int = 10,  # 类型：int；默认：10；作用：最多返回的相关切片数量，范围 1-100。
    similarity_threshold: float = 0.2,  # 类型：float；默认：0.2；作用：相似度最低阈值，范围 0-1。
    vector_similarity_weight: float = 0.3,  # 类型：float；默认：0.3；作用：向量相似度在混合检索中的权重，范围 0-1。
    keyword: bool = False,  # 类型：bool；默认：False；作用：是否启用关键词检索。
) -> RetrievalResponse:
    """在指定知识库中执行有边界的只读检索。

    参数：
        question (str，无默认值)：必填自然语言问题；不能为空，最多 8192 字符。
        dataset_ids (list[str]|None，默认 None)：知识库 ID 列表；None 会规范化为空列表，最多 200 个。
        document_ids (list[str]|None，默认 None)：文档 ID 列表；None 会规范化为空列表，最多 200 个。
        top_k (int，默认 10)：返回切片上限；代码位置就在本函数签名，随后写入 payload["top_k"]。
        similarity_threshold (float，默认 0.2)：相似度过滤阈值，取值 0 到 1。
        vector_similarity_weight (float，默认 0.3)：向量相似度权重，取值 0 到 1。
        keyword (bool，默认 False)：是否启用关键词检索；可与向量检索配置组合。

    返回：
        chunks (list[RetrievedChunk])：按相关性排序的检索切片。
        doc_aggs (list[DocumentAggregation])：按来源文档统计的命中数量。
        total (int)：检索命中的切片总数。
        ok/error_code/message/next_step：请求失败时返回的统一错误字段。
    """
    if not isinstance(question, str) or not question.strip():
        raise ValueError("question must be a non-empty string.")
    if len(question) > MAX_QUERY_LENGTH:
        raise ValueError(f"question must be at most {MAX_QUERY_LENGTH} characters.")
    _require_int(top_k, "top_k", 1, MAX_TOP_K)
    if not isinstance(similarity_threshold, (int, float)) or not 0 <= similarity_threshold <= 1:
        raise ValueError("similarity_threshold must be between 0 and 1.")
    if not isinstance(vector_similarity_weight, (int, float)) or not 0 <= vector_similarity_weight <= 1:
        raise ValueError("vector_similarity_weight must be between 0 and 1.")
    dataset_ids = _validate_id_list(dataset_ids, "dataset_ids")
    document_ids = _validate_id_list(document_ids, "document_ids")

    payload = {
        "question": question.strip(),  # str；必填；发送给 RAGFlow 的自然语言问题。
        "dataset_ids": dataset_ids,  # list[str]；默认 []；限定参与检索的知识库。
        "document_ids": document_ids,  # list[str]；默认 []；限定参与检索的文档。
        "page": 1,  # int；固定 1；MCP 工具不开放跨页检索。
        "page_size": min(top_k, MAX_PAGE_SIZE),  # int；默认与 top_k 相同；限制上游返回页大小。
        "top_k": top_k,  # int；默认 10；这里是 top_k=10 实际写入下游请求的位置。
        "similarity_threshold": similarity_threshold,  # float；默认 0.2；过滤低相似度结果。
        "vector_similarity_weight": vector_similarity_weight,  # float；默认 0.3；控制向量检索权重。
        "keyword": keyword,  # bool；默认 False；控制关键词检索开关。
    }
    try:
        result = await asyncio.to_thread(_request, "POST", "/api/v1/retrieval", payload=payload)
    except RuntimeError as exc:
        logger.warning("Knowledge retrieval failed: %s", exc)
        return _error_result("RETRIEVAL_FAILED", str(exc), "Check the API key, dataset IDs, and retrieval service logs.")
    if not isinstance(result, dict) or result.get("code") != 0:
        return _error_result(
            "RETRIEVAL_FAILED",
            _api_message(result, "Knowledge-base retrieval failed."),
            "Check the API key, dataset IDs, and retrieval service logs.",
        )
    return result.get("data") or {"chunks": []}


@mcp.resource("dongzhiyun://server-info", mime_type="application/json")
def dongzhiyun_server_info() -> str:
    """Expose non-sensitive MCP connection information as a read-only resource."""
    return json.dumps(
        {
            "name": "dongzhiyun",
            "transport": "stdio",
            "base_url": _base_url(),
            "authenticated_tools": ["dongzhiyun_list_knowledge_bases", "dongzhiyun_retrieve"],
            "secret_configured": bool(os.environ.get("RAGFLOW_API_KEY", "").strip()),
        },
        ensure_ascii=False,
    )


if __name__ == "__main__":
    mcp.run(transport="stdio")
