# HTTP / WS API Reference (Local Hub)

Base URL: `http://127.0.0.1:19527`  
WebSocket: `ws://127.0.0.1:19528`

## HTTP

### GET /api/health · /api/status

Hub runtime status.

### GET /api/agents

Discovered + connected agents.

### POST /api/agents/scan

Refresh inventory fingerprint scan.

### GET /api/agents/:id

Single agent record.

### GET /api/agents/connected

Agents currently registered on the bus.

### GET /api/context?q=&project=

List or search memories.

### POST /api/context

Upsert memory:

```json
{
  "kind": "fact",
  "title": "...",
  "body": "...",
  "scope": "global",
  "project": "optional",
  "tags": []
}
```

### POST /api/context/import

```json
{ "from": "claude|codex|cursor", "project": "optional", "limit": 20 }
```

### POST /api/context/migrate

```json
{ "targetAgent": "claude-code", "project": "optional" }
```

Returns `{ markdown, memories }`.

### GET /api/bus/messages

Recent bus messages.

### POST /api/bus/send

```json
{ "from": "ui", "to": "codex", "type": "chat", "payload": { "text": "hi" } }
```

### Network plane (Agent Network waist)

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/.well-known/huinet/agents` | Local discovery directory |
| GET | `/.well-known/agent-descriptions` | ANP-shaped directory (localhost) |
| GET | `/api/intent/schema` | IntentDoc schema (v1) |
| GET/POST | `/api/intent` | List / publish IntentDocs |
| POST | `/api/intent/import` | Import intents JSON array or `jsonl` string |
| POST | `/api/intent/:id/status` | Update intent status |
| GET | `/api/resolve?capability=` | Capability → candidate agents (`sessions=1` to include chat sessions; default peers only) |
| POST | `/api/deliver` | Unified deliver: bus + mailbox + last-mile; `to` string\|string[]; multi-peer → fanout traffic |
| GET/POST | `/api/plane` | Shared Plane list / post (`POST` body: `{ "kind": "claim\|evidence\|decision\|critique", "text": "..." }`) |
| POST | `/api/bus/consult` | Fan-out consult (`{ "from", "to": string[], "message" }`) |
| GET | `/api/status` | Hub dashboard counters (`openPeers`, `intentCount`, `planeCount`, …) |
| POST | `/api/demo/seed` | Seed synthetic demo peers (cold-start / Show HN; survives scan merge) |
| GET | `/api/traffic?limit=` | Traffic ledger by topology (`unicast` / `fanout` / `broadcast`) ↔ tokens |
| GET | `/api/lastmile?agentId=` | Last-mile drop paths (`WAKE.md`, `inbox.jsonl`) |
| POST | `/api/agents/connect-all` | Join all discovered peers (A2A open + MCP wire where possible) |
| GET | `/api/doctor` | Local hub readiness checks |


Examples: [intentdoc.v1.json](./examples/intentdoc.v1.json), [intents.example.jsonl](./examples/intents.example.jsonl)  
See also [network-vs-team.md](./network-vs-team.md), [join-network.md](./join-network.md).

### GET /api/mcp/config

MCP server snippet for client configs.

## WebSocket JSON-RPC methods

- `a2a.register` / `huinet.register`
- `a2a.listAgents`
- `a2a.getAgentInfo`
- `a2a.send`
- `a2a.broadcast`
- `a2a.heartbeat`
- `a2a.task.execute`
- `context.search` / `context.upsert` / `context.list` / `context.migrate` / `context.import`

Notifications: `a2a.connected`, `a2a.message`.
