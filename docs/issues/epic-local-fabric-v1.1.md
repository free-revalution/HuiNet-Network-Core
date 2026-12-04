# Issue draft — Epic update (replace #4 body)

**Title:** `[Epic] Local Agent Fabric v1.1 — callable hub (done) + next polish`

## Summary

HuiNet is a **localhost A2A network waist** (discover → deliver → ledger → WAKE), callable like `dockerd` via CLI / MCP / `@huinet/network/sdk`. It is **not** an Agent Team orchestrator.

## Shipped (v1.0.0 → v1.1.0)

### Positioning
- [x] Bilingual README: topology-first local fabric
- [x] GitHub About / topics aligned (no P2P “revolutionary” pitch)
- [x] Flat OSS-style README diagrams (not AI posters) — `scripts/render-readme-diagrams.py`
- [x] Docs: `network-vs-team`, `embed`, `dev-plan`, `strategy-next`

### Network waist
- [x] Intent / resolve / deliver / plane / traffic / last-mile
- [x] Discovery: `/.well-known/huinet/agents`, Agent Cards

### Embeddable fabric (P0–P5)
- [x] SDK `HuiNetClient`
- [x] Presence + worktree lease (409 on conflict)
- [x] WAKE.md schema v1
- [x] Activity ledger (`ledger.jsonl`)
- [x] CI sidecar + `.github/workflows/sidecar.yml`
- [x] Optional HTTP egress

## Open follow-ups (help wanted)

### Docs / distribution
- [ ] Publish `@huinet/network@1.1.0` to npmjs (optional; Releases tarball already ships)
- [ ] Close or supersede HelloGitHub [#3183](https://github.com/521xueweihan/HelloGitHub/issues/3183) P2P pitch with local-fabric wording
- [ ] 60s GIF: `demo` → topology → traffic → WAKE file

### Product
- [ ] Live inject into Zed ACP / harness hooks (file WAKE is done; session inject is next)
- [ ] Progressive MCP tool disclosure (token budget)
- [ ] Default observer landing: keep topology, but surface lease/ledger chips

### Non-goals
Team orchestrator · MCP-as-bus · global agent registry · ANP meta-negotiation on localhost

## References
- https://github.com/free-revalution/HuiNet-Network-Core/releases/tag/v1.1.0
- `docs/embed.md` · `docs/dev-plan.md` · `docs/strategy-next.md`
