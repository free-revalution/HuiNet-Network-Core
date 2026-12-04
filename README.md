<div align="center">

<a href="https://github.com/free-revalution/HuiNet-Network-Core"><img src="docs/assets/logo.svg" width="96" alt="HuiNet"></a>

# HuiNet

### All your agents, one local fabric. Topology you can see.

**Cursor talks to Claude Code. Codex fans out to a researcher. Offline peers still wake.**  
Scan what’s on the machine, join the ones you want, deliver with a traffic ledger — hops, tokens, and a file each agent can open.

[![License: MIT](https://img.shields.io/badge/license-MIT-111111)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D18-111111?logo=nodedotjs&logoColor=white)](package.json)
[![Release](https://img.shields.io/github/v/release/free-revalution/HuiNet-Network-Core?display_name=tag&label=release&color=111111)](https://github.com/free-revalution/HuiNet-Network-Core/releases)
[![Local-only](https://img.shields.io/badge/network-127.0.0.1-111111)](#quick-start)
![macOS](https://img.shields.io/badge/macOS-000000?logo=apple&logoColor=white)
![Linux](https://img.shields.io/badge/Linux-FCC624?logo=linux&logoColor=black)
![Windows](https://img.shields.io/badge/Windows-0078D4?logo=windows&logoColor=white)

**[Releases](https://github.com/free-revalution/HuiNet-Network-Core/releases)** · **[Install](INSTALL.md)** · **[API](docs/api-reference.md)** · **[Embed](docs/embed.md)** · **English** · [简体中文](README.zh-CN.md)

</div>

<p align="center">
  <img src="docs/assets/ui-peers.png" width="900" alt="HuiNet Peers view: topology map of agents on the local fabric, edges from real traffic, peer detail with last-mile paths">
</p>

## Is HuiNet for you?

Each agent keeps its own sessions, MCP wiring, and inbox. You can open five tools on one laptop and still not know who can hear whom, whether a deliver landed, or how expensive a fan-out was. HuiNet puts that behind one local hub:

- **See who’s on-net**: inventory scan finds harnesses and session nodes; the observer opens on a map, not a settings dump.
- **Move a message**: `intent → resolve → deliver`, classified as `unicast` / `fanout` / `broadcast`, with hops and induced token cost.
- **Leave a wake**: offline or MCP-only peers still get `WAKE.md` + mailbox under `~/.huinet/lastmile/`.
- **Stay on localhost**: Hub binds to `127.0.0.1`; MCP is the access adapter, not the network itself.

It’s for you if you run more than one agent on the same machine and care who can talk to whom. If one agent on its vendor’s own plan is enough, you don’t need it.

Runs as a local Hub + CLI + MCP + observer UI (`huinet app` or the browser).

## Quick start

**1 · Install.** From source (or grab a [Release](https://github.com/free-revalution/HuiNet-Network-Core/releases)):

```sh
git clone https://github.com/free-revalution/HuiNet-Network-Core.git
cd HuiNet-Network-Core
npm install && npm run build && npm run build:ui
npm link
```

**2 · Start the hub** and seed a readable demo:

```sh
huinet start
huinet demo                 # demo peers + fanout traffic
huinet traffic report       # topology cost breakdown
open http://127.0.0.1:19527 # observer UI
# or: huinet app
```

**3 · Deliver** to peers (and leave a wake when they aren’t live):

```sh
huinet deliver --to demo-coder --text 'ping'
# → ~/.huinet/lastmile/<agentId>/WAKE.md
```

Or wire MCP as the access adapter:

```sh
huinet mcp install-config --write
# or point your client at: huinet mcp serve
```

Day-one commands: `huinet doctor` · `huinet agents scan` · `huinet ps` · `huinet intent list` · `huinet plane list`.

## Supported agents

Cursor · Claude Code · Codex · Copilot · Gemini · OpenCode · Windsurf · Kiro · … (+ session nodes the inventory can see)

HuiNet shows what’s installed on your machine; anything that can speak MCP or call the Hub HTTP/WS surface can join the fabric too. See [agent integration](docs/agent-integration.md).

## How it fits together

The Hub at `127.0.0.1:19527` (WS `:19528`) is the waist: discovery, Agent Cards, intent / resolve / deliver, traffic ledger, Shared Plane, and last-mile. CLI, MCP, SDK, and the observer are faces onto the same localhost fabric.

<p align="center">
  <img src="docs/assets/architecture.svg" alt="How HuiNet fits together: your agents talk to the local Hub at 127.0.0.1:19527, which exposes topology, traffic ledger, and last-mile WAKE paths">
</p>

## What it does

### Topology first · traffic you can count

Default view is a peer map. Edges appear from **real traffic**, not decoration. The Network page puts unicast / fanout / broadcast next to hops and induced token cost — `huinet traffic report` is the CLI twin.

<p align="center">
  <img src="docs/assets/ui-network.png" width="900" alt="HuiNet Network view: on-net counts, cost of unicast vs fanout vs broadcast, recent traffic, peer detail with last-mile paths">
</p>

| | |
| :-- | :-- |
| **Three ways to send** | One-to-one, one-to-many, to everyone — wider bar means more tokens for the same content |
| **Ledger** | Recent events with topology, hops, and token cost |
| **Last-mile** | Inspector shows `~/.huinet/lastmile/<id>/` for the selected peer; deliver writes `WAKE.md` + `inbox.jsonl` |

### Intent that circulates

Publish a goal → resolve by capability → deliver to candidates. Shared Plane holds claims, evidence, decisions, and critiques beside the traffic.

```sh
huinet intent publish --goal 'summarize the repo' --caps research,write
huinet intent resolve --id <intentId>
huinet deliver --to <agentId> --text '…'
huinet plane list
```

### Embed & control

| | |
| :-- | :-- |
| **SDK** | `@huinet/network/sdk`, worktree lease, structured WAKE v1, activity ledger |
| **CI** | Sidecar script for fabric checks in GitHub Actions |
| **Control** | CLI (`huinet …`), MCP (`huinet mcp serve`), HTTP + WS |
| **Egress** | Optional A2A HTTP forwarder when you need to leave localhost on purpose |

See [embed](docs/embed.md).

## Documentation

| | |
| :-- | :-- |
| **[Install](INSTALL.md)** | Source, Release tarball, verify |
| **[Join the network](docs/join-network.md)** | Connect peers & adapters |
| **[API reference](docs/api-reference.md)** | HTTP / RPC surface |
| **[Agent integration](docs/agent-integration.md)** | Wire a harness |
| **[Embed](docs/embed.md)** | SDK · CI sidecar · egress |
| **[Network vs team](docs/network-vs-team.md)** | Fabric waist, not task orchestrator |
| **[Dev plan](docs/dev-plan.md)** | Roadmap after v1.0.0 |
| **[Changelog](CHANGELOG.md)** | Release notes |

## License

[MIT](LICENSE)
