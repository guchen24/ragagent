# Dongzhiyun MCP

This directory contains the local read-only MCP service used by Codex.

## Tools

- `dongzhiyun_system_ping`: checks the local API process without authentication.
- `dongzhiyun_list_knowledge_bases`: lists knowledge bases available to `RAGFLOW_API_KEY`.
- `dongzhiyun_retrieve`: searches knowledge-base chunks with bounded parameters.
- `dongzhiyun://server-info`: exposes non-sensitive connection metadata.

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
