#!/usr/bin/env bash
# End-to-end smoke for HuiNet v1.0.0 feature surface (CLI + Hub HTTP).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
export PATH="$ROOT/bin:$PATH"
cd "$ROOT"

echo "== build =="
npm run build >/tmp/huinet-smoke-build.log
npm run build:ui >/tmp/huinet-smoke-ui.log

echo "== version =="
ver="$(node dist/cli/index.js --version)"
echo "huinet $ver"
[[ "$ver" == "1.0.0" ]]

echo "== hub lifecycle =="
node dist/cli/index.js stop >/dev/null 2>&1 || true
node dist/cli/index.js start
sleep 1
node dist/cli/index.js status

echo "== doctor / demo / traffic =="
node dist/cli/index.js doctor
node dist/cli/index.js demo
node dist/cli/index.js traffic report | head -40

echo "== agents / intent / resolve / deliver =="
node dist/cli/index.js agents scan | head -40
node dist/cli/index.js intent list | head -20 || true
node dist/cli/index.js resolve --capabilities mcp --all | head -30
node dist/cli/index.js deliver --to demo-coder,demo-researcher --text 'smoke fanout' | head -40

echo "== fabric surfaces =="
node dist/cli/index.js tasks list | head -20 || true
node dist/cli/index.js brief show | head -20 || true
node dist/cli/index.js bus peers | head -20 || true
node dist/cli/index.js plane list | head -20 || true
node dist/cli/index.js context list | head -20 || true

echo "== HTTP audit =="
bash "$ROOT/scripts/audit-network.sh"

echo "== mcp status =="
node dist/cli/index.js mcp status | head -40 || true

echo "== stop =="
node dist/cli/index.js stop

echo
echo "smoke-v1: OK"
