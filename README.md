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

Your laptop already runs Cursor, Claude Code, Codex…  
**HuiNet turns that shared machine into a readable Agent-to-Agent fabric** — who is on-net, which edges carry traffic, what it costs, and how messages land in each agent’s last mile.

<p align="center">
  <img src="docs/assets/topology.png" alt="Local fabric: peers connected through the HuiNet hub" width="760" />
</p>

## What makes it special

<table>
<tr>
<td width="50%">

**1. Topology first**  
Default view is a peer map. Edges appear from **real traffic**, not decoration.

</td>
<td width="50%">

**2. Traffic ↔ tokens**  
Every deliver is classified as `unicast` / `fanout` / `broadcast`, with hops and induced token cost.

</td>
</tr>
<tr>
<td>

**3. Last-mile that sticks**  
Delivery ends in files agents can wake on:

`~/.huinet/lastmile/<id>/WAKE.md`  
`inbox.jsonl`

</td>
<td>

**4. Intent that circulates**  
Publish a goal → resolve by capability → deliver to candidates. Cards and IntentDocs ride the fabric after it is visible.

</td>
</tr>
</table>

<p align="center">
  <img src="docs/assets/traffic-cost.png" alt="Traffic ledger: unicast fanout broadcast cost bars" width="760" />
</p>

<p align="center">
  <img src="docs/assets/lastmile.png" alt="Last-mile path from deliver to WAKE.md" width="760" />
</p>

## Quick start

**v1.0.0** downloadable tarball: [Releases](https://github.com/free-revalution/HuiNet-Network-Core/releases) · full steps in [INSTALL.md](INSTALL.md)

```bash
git clone https://github.com/free-revalution/HuiNet-Network-Core.git
cd HuiNet-Network-Core
npm install && npm run build && npm run build:ui
npm link

huinet start
huinet demo                 # seeds demo peers + fanout traffic
huinet traffic report       # topology cost breakdown
open http://127.0.0.1:19527 # observer UI
```

```bash
huinet deliver --to demo-coder,demo-researcher --text 'fanout ping'
# → ~/.huinet/lastmile/<agentId>/WAKE.md
```

Attach via MCP (access adapter):

```bash
huinet mcp install-config --write
# or:  "args": ["mcp", "serve"]
```

<p align="center">
  <img src="docs/assets/dashboard-en.png" alt="HuiNet observer UI (English)" width="760" />
</p>

## How it runs

| Piece | Role |
|:------|:-----|
| **Local Hub** (`127.0.0.1:19527`) | Fabric daemon — discovery, deliver, ledger |
| **CLI / MCP** | Control plane |
| **Observer UI** | Read-first map of topology & traffic |

```
 Cursor · Claude · Codex  ──►  Local Hub  ──►  topology · traffic · last-mile
                               127.0.0.1         Intent · Cards · Shared Plane
```

Inspired by [A2A](https://a2a-protocol.org/) · [ANP](https://arxiv.org/abs/2508.00007) · [IoA](https://arxiv.org/abs/2505.07176) — scoped to localhost.

## Docs

| | |
|:--|:--|
| [Join the network](docs/join-network.md) | Connect peers & adapters |
| [API reference](docs/api-reference.md) | HTTP / RPC surface |
| [Agent integration](docs/agent-integration.md) | Wire a harness |
| [Show HN draft](docs/show-hn.md) | Short pitch |

## License

[MIT](LICENSE)
