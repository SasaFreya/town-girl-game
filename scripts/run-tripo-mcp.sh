#!/usr/bin/env bash
# 启动 Tripo3D MCP 服务；API 密钥从项目 .env.local 读取（勿提交）
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ENV_FILE="$ROOT/.env.local"
TRIPO_MCP_HOME="${TRIPO_MCP_HOME:-$HOME/.local/tripo-mcp-api}"
PYTHON="$TRIPO_MCP_HOME/.venv/bin/python"
MAIN="$TRIPO_MCP_HOME/src/main.py"

if [[ ! -x "$PYTHON" ]]; then
  echo "未找到 Tripo MCP 虚拟环境：$PYTHON" >&2
  echo "请先按 docs/tripo-mcp.md 完成安装。" >&2
  exit 1
fi

if [[ -f "$ENV_FILE" ]]; then
  set -a
  # shellcheck disable=SC1090
  source "$ENV_FILE"
  set +a
fi

if [[ -z "${TRIPO_API_KEY:-}" ]]; then
  echo "TRIPO_API_KEY 未设置。请在 $ENV_FILE 中添加。" >&2
  exit 1
fi

cd "$TRIPO_MCP_HOME/src"
exec "$PYTHON" "$MAIN"
