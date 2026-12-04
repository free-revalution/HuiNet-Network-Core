# HuiNet development plan (post-v1.0.0)

Aligned with [strategy-next.md](./strategy-next.md). Goal: callable host fabric (dockerd-like), not an orchestrator.

## Phases & acceptance

| Phase | Deliverable | Done when |
|-------|-------------|-----------|
| **P0** Socket contract | TS SDK client + A2A-shaped types; HTTP API for register / resolve / deliver / subscribe helpers | `import { HuiNetClient } from '@huinet/network/sdk'`; conformance unit tests pass |
| **P1** Presence + lease | Heartbeat + worktree single-writer lease; deliver respects busy/lease | `POST /api/v1/lease`; colliding acquire returns 409 |
| **P2** Structured WAKE | WAKE.md v1 schema (changed / verified / risk / next) | File parses with `parseWakeDoc`; last-mile writes schema |
| **P3** Activity ledger | Append-only task/file/outcome/failure log + export | `GET /api/v1/ledger`; JSONL under `~/.huinet/ledger.jsonl` |
| **P4** Embeddable | npm export path, CI sidecar notes, protocol fixtures | `exports["./sdk"]` published; fixture JSON in `docs/examples/` |
| **P5** Egress | Optional forward to remote A2A HTTP | `POST /api/v1/egress`; CLI `huinet egress`; unit tests with mock server |

## Non-goals (this sprint)

Team orchestrator · MCP-as-bus · global registry · ANP negotiation · Electron UI redesign

## Implementation order (this sprint)

1. Protocol types: A2A shapes + WAKE v1  
2. Presence / lease store  
3. Activity ledger  
4. SDK HTTP client  
5. Hub HTTP `/api/v1/*` + wire into deliver / last-mile  
6. Tests + CLI surface (`lease`, `ledger`)  
7. Docs link from README  

## Status

- [x] Plan written  
- [x] P0 SDK + A2A dual-write on deliver (`@huinet/network/sdk`, `/api/v1/*`)  
- [x] P1 Presence + worktree lease (`huinet lease`, 409 on conflict)  
- [x] P2 Structured WAKE v1 (schema in last-mile)  
- [x] P3 Activity ledger (`huinet ledger`, `ledger.jsonl`)  
- [x] P4 fixtures + `scripts/sidecar.sh` + `.github/workflows/sidecar.yml` + [embed.md](./embed.md)  
- [x] P5 optional egress (`/api/v1/egress`, `huinet egress`, SDK `client.egress`)  
