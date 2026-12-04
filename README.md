<div align="center">

<img src="docs/assets/logo.svg" alt="HuiNet" width="96" height="96" />

# HuiNet

### Local A2A network runtime — topology you can see, traffic you can count

[![License: MIT](https://img.shields.io/badge/license-MIT-111111)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D18-111111?logo=nodedotjs&logoColor=white)](package.json)
[![Release](https://img.shields.io/github/v/release/free-revalution/HuiNet-Network-Core?display_name=tag&label=release)](https://github.com/free-revalution/HuiNet-Network-Core/releases)
[![Local-only](https://img.shields.io/badge/network-127.0.0.1-5B9CFF)](#quick-start)

**English** · [简体中文](README.zh-CN.md)

[Quick start](#quick-start) · [Install](INSTALL.md) · [Releases](https://github.com/free-revalution/HuiNet-Network-Core/releases) · [API](docs/api-reference.md)

</div>

---

Your laptop already runs Cursor, Claude Code, Codex, and friends — each in its own silo.  
**HuiNet turns that shared machine into a readable Agent-to-Agent fabric**: who is on-net, which edges carry traffic, what it costs in tokens, and how a message lands in each agent’s last mile.

It is a **local network waist**, not another chat UI or task orchestrator. Protocol ideas from [A2A](https://a2a-protocol.org/), [ANP](https://arxiv.org/abs/2508.00007), and [IoA](https://arxiv.org/abs/2505.07176) are scoped to `127.0.0.1` so you can see the topology before you debate the wire format.

<p align="center">
  <img src="docs/assets/architecture.png" alt="Callable Local Hub between agents and observable fabric surfaces" width="760" />
</p>

<p align="center">
  <img src="docs/assets/topology.png" alt="Local fabric: peers connected through the HuiNet hub" width="760" />
</p>

## Why it exists

Agent tools multiply on one machine, but connectivity stays opaque: who can hear whom, whether a deliver actually arrived, and how expensive a fan-out was. HuiNet makes that plane **observable and operable**:

1. **See the peers** — inventory scan finds harnesses and session nodes; the observer opens on a map, not a settings dump.
2. **Move a message** — `intent → resolve → deliver` with a traffic ledger (`unicast` / `fanout` / `broadcast`).
3. **Leave a wake** — offline or MCP-only peers still get `WAKE.md` + mailbox under `~/.huinet/lastmile/`.
4. **Stay local** — Hub binds to localhost; MCP is the access adapter, not the network itself.

## What makes it special

<table>
<tr>
<td width="50%">

**1. Topology first**  
Default view is a peer map. Edges appear from **real traffic**, not decoration. When the map is clear, IntentDocs and Cards have somewhere to ride.

</td>
<td width="50%">

**2. Traffic ↔ tokens**  
Every deliver is classified as `unicast` / `fanout` / `broadcast`, with hops and induced token cost. `huinet traffic report` is the CLI twin of the UI ledger.

</td>
</tr>
<tr>
<td>

**3. Last-mile that sticks**  
Delivery ends in files agents can wake on:

`~/.huinet/lastmile/<id>/WAKE.md`  
`inbox.jsonl`

Live peers also get bus / mailbox / WS when they are open.

</td>
<td>

**4. Intent that circulates**  
Publish a goal → resolve by capability → deliver to candidates. Shared Plane holds claims, evidence, decisions, and critiques beside the traffic.

</td>
</tr>
</table>

<p align="center">
  <img src="docs/assets/traffic-cost.png" alt="Traffic ledger: unicast fanout broadcast cost bars" width="760" />
</p>

<p align="center">
  <img src="docs/assets/lastmile.png" alt="Last-mile path from deliver to WAKE.md" width="760" />
</p>

## What you get in v1.1.0

| Area | Capabilities |
|:-----|:-------------|
| **Hub** | Discovery, Agent Cards, Intent / resolve / deliver, traffic ledger, Shared Plane, last-mile |
| **Embed** | `@huinet/network/sdk`, worktree **lease**, structured **WAKE v1**, activity **ledger**, CI **sidecar** |
| **Fabric** | Mailbox, tasks, Fabric Brief, consult fan-out, JSON Canvas export, context store + related links |
| **Control** | CLI (`huinet …`), MCP tools (`huinet mcp serve`), HTTP + WS on `:19527` / `:19528` |
| **Observer** | Topology / peers / traffic / intent / plane UI — `huinet app` or browser |
| **Inventory** | Cursor, Claude Code, Codex, Copilot, Gemini, OpenCode, Windsurf, Kiro, … (+ session nodes) |

## Quick start

**Latest release:** [Releases](https://github.com/free-revalution/HuiNet-Network-Core/releases) · [INSTALL.md](INSTALL.md) · embed guide [docs/embed.md](docs/embed.md)

```bash
git clone https://github.com/free-revalution/HuiNet-Network-Core.git
cd HuiNet-Network-Core
npm install && npm run build && npm run build:ui
npm link

huinet start
huinet demo                 # seeds demo peers + fanout traffic
huinet traffic report       # topology cost breakdown
open http://127.0.0.1:19527 # observer UI
# or: huinet app
```

```bash
huinet deliver --to demo-coder,demo-researcher --text 'fanout ping'
# → ~/.huinet/lastmile/<agentId>/WAKE.md
```

Attach via MCP (access adapter):

```bash
huinet mcp install-config --write
# or point your client at: huinet mcp serve
```

Useful day-one commands: `huinet doctor` · `huinet agents scan` · `huinet ps` · `huinet intent list` · `huinet plane list`.

<p align="center">
  <img src="docs/assets/dashboard-en.png" alt="HuiNet observer UI (English)" width="760" />
</p>

## How it runs

| Piece | Role |
|:------|:-----|
| **Local Hub** (`127.0.0.1:19527`) | Fabric daemon — discovery, deliver, ledger, memory |
| **CLI / MCP** | Control plane for humans and agent clients |
| **Observer UI** | Read-first map of topology & traffic (`huinet app`) |

**Typical loop:** scan / join peers → publish intent → resolve by capability → deliver → read traffic + structured `WAKE.md` → pin brief or post a plane decision.  
The Hub is the waist; desktop, MCP, and SDK are faces onto the same localhost fabric. See [network vs team](docs/network-vs-team.md) and [embed](docs/embed.md).

## Docs

| | |
|:--|:--|
| [Install](INSTALL.md) | Source, Release tarball, verify |
| [Join the network](docs/join-network.md) | Connect peers & adapters |
| [API reference](docs/api-reference.md) | HTTP / RPC surface |
| [Agent integration](docs/agent-integration.md) | Wire a harness |
| [Launch copy](docs/show-hn.md) | Show HN / 中文短帖 / HelloGitHub |
| [Dev plan](docs/dev-plan.md) | P0–P5 roadmap after v1.0.0 |
| [Embed](docs/embed.md) | SDK · CI sidecar · egress |
| [Strategy](docs/strategy-next.md) | Docker-like infrastructure thesis |
| [Changelog](CHANGELOG.md) | Release notes |

## License

[MIT](LICENSE)
