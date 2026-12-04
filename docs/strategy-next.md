# HuiNet next strategy — become callable agent infrastructure

**Date:** 2026-12-04  
**Goal:** HuiNet becomes to AI project stacks what `dockerd` is to containers — a boring, callable host network others build on — without becoming Compose, CrewAI, or another MCP bus.  
**Interactive board:** open the Cursor canvas `huinet-next-strategy` beside chat.

---

## 1. Thesis (reframed Docker ambition)

Docker won because **every framework could call a daemon**. The packaging half of “Docker for agents” already exists (Compose + MCP catalog + sandboxes). What is missing is the **network object**:

| Docker | Agent fabric |
|--------|----------------|
| `dockerd` socket | One control socket per machine |
| `docker ps` | Presence / heartbeat |
| DNS name | Stable agent id → volatile endpoint |
| Publish ports | Last-mile into live harness |
| `docker logs` | Traffic / task ledger |
| Compose / Hub | **Out of scope** (already crowded, cold on HN) |

**North-star test:** a third-party repo depends on HuiNet without forking the UI; delivers a structured WAKE; reads the ledger; then can swap daemons if the wire is open. Topology UI is marketing; **the socket contract is the product**.

---

## 2. What the field actually wants (HN + Reddit)

### Hot (build toward these)

1. **Last-mile handoff between coding agents**  
   Reddit (`r/ClaudeCode`): when agent A needs what B found, “the transfer mechanism is me, copy pasting… like 2005.” People want a **structured note** (changed / verified / still risky), not another chat window.  
   Implication: upgrade `WAKE.md` from free-form dump → **schema + resume prompt**.

2. **Visibility / control plane**  
   Ask HN “control plane for local AI agents”; Claude Code team dashboards at 53–77 points. Pain is tmux panes and jsonl, not lack of a protocol brand.  
   Implication: **ledger as a first-class product** (task id, files, outcome, failed attempts).

3. **Worktree leases / collision avoidance**  
   Parallel Claude agents collide on build/test; “another agent in this codebase”; zombie agents.  
   Implication: **busy gate + single-writer lease** on repo/worktree.

4. **MCP as tool access with budget**  
   mcp2cli (146pts): tool schemas burn context. Gateways win for discovery/credentials.  
   Implication: MCP adapter = **one endpoint + progressive disclosure + call log** — never “agents converse over MCP.”

### Warm (borrow the shape, don’t lead the brand)

5. **A2A**  
   Launch ~450pts / 280 comments; later Ask HN “is anyone using A2A?” ~96pts — honest answer skews **no**. Token cost and unreadability cited.  
   Implication: speak **A2A Task/Card/Message on the wire**; pitch the **felt job** (handoff + ledger), not the acronym.

### Cold (do not build / do not pitch)

| Category | Evidence | Why cold |
|----------|----------|----------|
| MCP message bus / agent council | Show HNs at 1–8pts, often 0 comments | Protocol waiting for a second agent |
| Agent registries (laptop) | 2–3pt Show HNs | Useful at org/internet scale; on one machine = presence, not a phone book |
| “Docker Compose for AI Agents” | AgentMesh 3pts / 0 comments | Developers already have Docker; isolation is Cua/sandboxes, not YAML |
| Shared memory pools | Reddit: “sharing all memory is a trap” | Distilled verified units (Cq, 225pts) win; chat dumps fail |

**X:** account search unavailable this session; Twitter referrers to the repo historically existed but did not convert — treat as distribution channel after the product job is sharp, not as demand discovery.

---

## 3. Papers & protocols — what to align with

| Source | Takeaway for HuiNet |
|--------|---------------------|
| **A2A** (a2a-protocol.org, LF) | Horizontal agent protocol: Card, Task lifecycle, Message/Part/Artifact, streaming. Discovery is well-known URL / curated registry / pinned config — **no localhost multi-harness registry**. MCP is vertical (tools). |
| **ANP** arXiv [2508.00007](https://arxiv.org/abs/2508.00007) | DID + meta-protocol negotiation + discovery for the **open internet**. Too expensive as the local hot path. |
| **Agora** arXiv [2410.11905](https://arxiv.org/abs/2410.11905) | Communication trilemma: frequent traffic must be a **fixed routine**. Localhost = A2A objects. |
| **IoA survey** [2505.07176](https://arxiv.org/abs/2505.07176) | Registry needs liveness, least disclosure; self-reported cards lie / go stale. |
| **IoA system** [2407.07061](https://arxiv.org/abs/2407.07061) | Registry + route + wrapper is infrastructure; team formation is orchestrator — **leave to caller**. |
| **MCP** | Host↔server tools; 2026 tasks = deferred **tool** results ≠ A2A agent tasks. Bad mesh by design. |
| **Zed ACP** | Editor spawns agent; last-mile into buffer/permissions. Decouple agent from IDE (HN ~281pts). |
| **AGNTCY / NANDA** | Internet directory / signed index. Optional **egress**, not the laptop daemon. |
| **CACM** “A2A Needs an Agent Registry…” | At scale static graphs rot; at laptop scale the gap is **presence**, not DHT. |
| **Docker blogs** | Compose packages model+agent+MCP; sandboxes isolate actors. Neither discovers peers nor delivers into a live session. |

---

## 4. Gap vs HuiNet v1.0

**Already strong:** local hub, inventory, topology UI, intent/resolve/deliver, traffic classes, WAKE/mailbox, MCP tools, cards, fabric tasks/brief, demo path.

**Missing for infrastructure ambition:**

1. Stable **SDK + socket contract** others can implement  
2. Hard **presence / lease / busy** semantics  
3. **Structured WAKE** (verifiable handoff)  
4. Deliver into **live** ACP/CLI sessions (not only files)  
5. **Strict A2A** card/task dual-write for egress  
6. **Embed path**: npm publish, CI sidecar, conformance tests  

---

## 5. Roadmap (recommended)

| Phase | Window | Ship |
|-------|--------|------|
| **P0 Socket contract** | 2–4 w | `register / resolve / deliver / subscribe`; A2A payloads; TS SDK skeleton |
| **P1 Presence + lease** | 3–5 w | Heartbeat, busy/idle, worktree single-writer, resolve by repo/harness/skill |
| **P2 Structured last-mile** | 3–4 w | WAKE schema + adapters (file always; ACP/hooks when available) |
| **P3 Ledger product** | 2–3 w | Append-only task/file/outcome/failure log; export for CI |
| **P4 Embeddable** | 3–4 w | `@huinet/sdk`, Action/sidecar, protocol fixtures |
| **P5 Optional egress** | later | Forward to HTTP A2A peers; ANP/AGNTCY only off-box |

### Ranked feature backlog

1. Worktree / session lease + busy gate  
2. WAKE v1 schema + resume prompt  
3. `huinet` SDK + conformance tests  
4. Strict A2A card + task wire (dual-write)  
5. Live inject adapters (ACP / harness hooks)  
6. Ledger export + failed-attempt store  
7. MCP adapter: progressive tool disclosure  
8. Sidecar / GitHub Action for other repos  

### Explicit non-goals

- Team orchestrator · second tool protocol · global agent directory · shared memory pool · ANP negotiation on localhost · branding as “Compose for agents”

---

## 6. Adjacent products validating the job (late-2026)

These are not copy targets — they prove the **handoff / local multi-harness** job is real:

| Project | Angle | Implication for HuiNet |
|---------|-------|------------------------|
| [Convoy](https://convoy.bot/) | Local-first multi-agent orchestration; durable thread in repo; delivery receipt notes; loopback MCP; explicit **no** machine-to-machine transport | Validates structured delivery receipts + local waist; HuiNet should stay **network/daemon**, not another “chair/neuron” orchestrator UX |
| [WakeLoop](https://wakeloop.ai/) | Agents stay local; “Wake” starts in the right worktree/clone | Validates **wake-into-workspace** naming/job; compete on open protocol + ledger, not cloud project mapping |
| Coincide / similar blogs | Multi-agent handoff as a first-class workflow | Content market exists; ship schema + SDK, not more essays |

Differentiation: **open A2A-shaped socket + inspectable topology/ledger + embeddable SDK**, callable from any project — not a proprietary orchestration product.

## 7. Positioning

**Lead with:** “Handoff + ledger between the coding agents already on my laptop.”  
**Support with:** A2A-compatible wire so projects and other implementations can interoperate.  
**Avoid:** leading with A2A fame (recognized, unused) or MCP-bus / registry tropes (empirically cold).

---

## 8. References (selection)

- https://a2a-protocol.org/latest/specification/  
- https://developers.googleblog.com/en/a2a-a-new-era-of-agent-interoperability/  
- https://arxiv.org/abs/2508.00007 · https://arxiv.org/abs/2505.07176 · https://arxiv.org/abs/2407.07061 · https://arxiv.org/abs/2410.11905  
- https://modelcontextprotocol.io/  
- https://cacm.acm.org/blogcacm/patterns-endure-a2a-needs-an-agent-registry-before-it-needs-more-agents/  
- HN: 43631381 (A2A launch), 48582679 (anyone using A2A?), 45074147 (ACP), 47242849 (control plane)  
- Reddit: r/ClaudeCode multi-agent handoff / same-codebase threads; r/mcp tool discovery & gateways  
