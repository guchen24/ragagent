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
from typing import Any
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


def _error_result(code: str, message: str, hint: str) -> dict[str, Any]:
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
async def dongzhiyun_system_ping() -> dict[str, Any]:
    """Return a liveness result for the configured Dongzhiyun API."""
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
    page: int = 1,
    page_size: int = 30,
    keyword: str = "",
) -> dict[str, Any]:
    """List accessible knowledge bases with bounded pagination."""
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
    question: str,
    dataset_ids: list[str] | None = None,
    document_ids: list[str] | None = None,
    top_k: int = 10,
    similarity_threshold: float = 0.2,
    vector_similarity_weight: float = 0.3,
    keyword: bool = False,
) -> dict[str, Any]:
    """Run a bounded read-only retrieval request against the existing API."""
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
        "question": question.strip(),
        "dataset_ids": dataset_ids,
        "document_ids": document_ids,
        "page": 1,
        "page_size": min(top_k, MAX_PAGE_SIZE),
        "top_k": top_k,
        "similarity_threshold": similarity_threshold,
        "vector_similarity_weight": vector_similarity_weight,
        "keyword": keyword,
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
