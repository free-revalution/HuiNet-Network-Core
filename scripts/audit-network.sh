#!/usr/bin/env bash
# Quick health audit for Local Agent Network waist + fabric endpoints.
set -euo pipefail
HUB="${HUINET_HTTP:-http://127.0.0.1:19527}"
fail=0
check() {
  local name="$1" path="$2"
  local code
  code=$(curl -sS -o /tmp/huinet-audit.json -w '%{http_code}' "$HUB$path" || echo 000)
  if [[ "$code" == "200" ]]; then
    echo "PASS $name ($code)"
  else
    echo "FAIL $name ($code)"
    fail=$((fail + 1))
  fi
}

echo "Auditing $HUB"
check health /api/health
check status /api/status
check doctor /api/doctor
check intent.schema /api/intent/schema
check intent.list /api/intent
check plane /api/plane
check resolve '/api/resolve?capabilities=mcp&open=0'
check traffic /api/traffic
check lastmile '/api/lastmile?agentId=demo-coder'
check agents /api/agents
check agents.connected /api/agents/connected
check context /api/context
check bus.messages /api/bus/messages
check mailbox '/api/mailbox?agentId=demo-coder'
check tasks /api/tasks
check brief /api/brief
check fabric.canvas /api/fabric/canvas
check card /api/card
check mcp.status /api/mcp/status
check presence /api/v1/presence
check ledger '/api/v1/ledger?limit=5'
check anp '/.well-known/agent-descriptions'
check directory '/.well-known/huinet/agents'
check agent.json '/.well-known/agent.json'
check ui /

# demo seed is POST — probe separately
code=$(curl -sS -o /tmp/huinet-demo-seed.json -w '%{http_code}' -X POST \
  -H 'content-type: application/json' -d '{"open":true}' "$HUB/api/demo/seed" || echo 000)
if [[ "$code" == "200" ]]; then
  echo "PASS demo.seed ($code)"
else
  echo "FAIL demo.seed ($code)"
  fail=$((fail + 1))
fi

# deliver smoke after seed
code=$(curl -sS -o /tmp/huinet-deliver.json -w '%{http_code}' -X POST \
  -H 'content-type: application/json' \
  -d '{"to":["demo-coder","demo-researcher"],"text":"audit fanout ping"}' \
  "$HUB/api/deliver" || echo 000)
if [[ "$code" == "200" ]]; then
  echo "PASS deliver ($code)"
else
  echo "FAIL deliver ($code)"
  fail=$((fail + 1))
fi

echo
if [[ "$fail" -eq 0 ]]; then
  echo "All checks passed"
else
  echo "$fail check(s) failed"
  exit 1
fi
