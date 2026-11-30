#!/usr/bin/env bash
# 60-second Local Agent Network demo:
# Scan → Intent → Resolve → Deliver → Plane decision
set -euo pipefail

HUB="${HUINET_HTTP:-http://127.0.0.1:19527}"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

echo "== HuiNet 60s network demo =="
echo "Hub: $HUB"

echo "[1/7] health"
curl -fsS "$HUB/api/health" >/dev/null
echo "    ok"

echo "[2/7] seed demo peers (zero local agents required)"
curl -fsS -X POST "$HUB/api/demo/seed" -H 'content-type: application/json' -d '{"open":true}' >"$TMP/seed.json"
node -e "const j=require(process.argv[1]); console.log('    seeded', j.seeded);" "$TMP/seed.json"

echo "[3/7] scan agents"
curl -fsS -X POST "$HUB/api/agents/scan" -H 'content-type: application/json' -d '{}' >"$TMP/scan.json"
node -e "const j=require(process.argv[1]); console.log('    agents', (j.agents||[]).length);" "$TMP/scan.json"
# Best-effort: open real peers too
curl -fsS -X POST "$HUB/api/agents/connect-all" -H 'content-type: application/json' -d '{}' >/dev/null 2>&1 || true

echo "[4/7] publish IntentDoc"
cat >"$TMP/intent.json" <<'EOF'
{
  "goal": "Demo: confirm local Agent Network waist",
  "capabilities": ["code", "mcp"],
  "successCriteria": ["at least one resolve hit", "plane decision posted"],
  "from": "demo-60s"
}
EOF
curl -fsS -X POST "$HUB/api/intent" -H 'content-type: application/json' --data-binary @"$TMP/intent.json" >"$TMP/created.json"
INTENT_ID="$(node -e "console.log(require(process.argv[1]).id)" "$TMP/created.json")"
echo "    intent $INTENT_ID"

echo "[5/7] resolve capabilities"
curl -fsS "$HUB/api/resolve?capabilities=code,mcp" >"$TMP/hits.json"
# Fallback: include offline inventory peers if none are open yet
if ! node -e "process.exit((require(process.argv[1]).hits||[]).length?0:1)" "$TMP/hits.json"; then
  curl -fsS "$HUB/api/resolve?capabilities=code,mcp&open=0" >"$TMP/hits.json"
fi
node -e "
const j=require(process.argv[1]);
const names=(j.hits||[]).slice(0,3).map(h=>h.name).join(' | ')||'(none)';
console.log('    hits', (j.hits||[]).length, names);
if(!(j.hits||[]).length){ console.error('no resolve hits'); process.exit(2); }
" "$TMP/hits.json"

echo "[6/7] deliver intent"
node -e "
const hits=require(process.argv[1]).hits.slice(0,3).map(h=>h.agentId);
const body={ to: hits, text: 'Demo intent deliver', intentId: process.argv[2], from: 'demo-60s' };
require('fs').writeFileSync(process.argv[3], JSON.stringify(body));
" "$TMP/hits.json" "$INTENT_ID" "$TMP/deliver.json"
curl -fsS -X POST "$HUB/api/deliver" -H 'content-type: application/json' --data-binary @"$TMP/deliver.json" >"$TMP/delivered.json"
node -e "console.log('    delivered', require(process.argv[1]).delivered);" "$TMP/delivered.json"

echo "[7/7] Shared Plane decision"
node -e "
const body={ kind:'decision', text:'Network waist demo succeeded', intentId: process.argv[1], agentId:'demo-60s' };
require('fs').writeFileSync(process.argv[2], JSON.stringify(body));
" "$INTENT_ID" "$TMP/plane.json"
curl -fsS -X POST "$HUB/api/plane" -H 'content-type: application/json' --data-binary @"$TMP/plane.json" >"$TMP/plane-out.json"
node -e "const j=require(process.argv[1]); console.log('    plane', j.id, j.kind);" "$TMP/plane-out.json"

echo
echo "Done. Open UI → Directory / Intent / Plane, or:"
echo "  curl -s $HUB/api/intent | head"
echo "  curl -s $HUB/api/plane | head"
