#!/usr/bin/env bash
# HuiNet CI sidecar — start ephemeral hub, seed, deliver, assert ledger, stop.
# Usage (from repo root):
#   bash scripts/sidecar.sh
# Exit 0 on success. Suitable for GitHub Actions / other project CI.

set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

export HUINET_HOME="${HUINET_HOME:-$(mktemp -d /tmp/huinet-sidecar-XXXXXX)}"
export HOME="${HOME:-$HUINET_HOME}"
# Isolate state under HUINET_HOME via nested .huinet when we point paths — hub uses os.homedir().
# For CI we set HOME to the temp dir so ~/.huinet is disposable.
export HOME="$HUINET_HOME"

cleanup() {
  node dist/cli/index.js stop >/dev/null 2>&1 || true
}
trap cleanup EXIT

echo "== sidecar: build =="
npm run build >/tmp/huinet-sidecar-build.log

echo "== sidecar: start hub =="
node dist/cli/index.js start
sleep 1
node dist/cli/index.js status

echo "== sidecar: seed + deliver =="
node dist/cli/index.js demo
node dist/cli/index.js deliver --to demo-coder,demo-researcher --text 'sidecar fanout' \
  >/tmp/huinet-sidecar-deliver.log || true

# Prefer API for structured wake fields
HUB="${HUINET_HTTP:-http://127.0.0.1:19527}"
curl -sS -X POST "$HUB/api/v1/register" \
  -H 'content-type: application/json' \
  -d '{"agentId":"sidecar-ci","harness":"ci","projectPath":"'"$ROOT"'"}' >/dev/null

curl -sS -X POST "$HUB/api/deliver" \
  -H 'content-type: application/json' \
  -d '{"to":"demo-coder","text":"sidecar structured wake","from":"sidecar-ci","changed":["scripts/sidecar.sh"],"verified":["sidecar"],"next":["exit 0"],"allowBusy":true}' \
  | tee /tmp/huinet-sidecar-api.json | grep -q '"ok":true'

echo "== sidecar: ledger + fixtures =="
curl -sS "$HUB/api/v1/ledger?limit=10" | grep -q deliver
node -e "
const fs=require('fs');
const wake=require('./docs/examples/fixtures/wake-v1.example.json');
const task=require('./docs/examples/fixtures/a2a-task.example.json');
const card=require('./docs/examples/fixtures/a2a-agent-card.slim.json');
if(wake.schema!=='1') process.exit(2);
if(!task.id||!task.status) process.exit(3);
if(!card['x-huinet']?.agentId) process.exit(4);
console.log('fixtures ok');
"

echo "== sidecar: audit =="
bash "$ROOT/scripts/audit-network.sh"

echo
echo "sidecar: OK (HOME=$HOME)"
