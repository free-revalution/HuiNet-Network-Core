<div align="center">

<img src="docs/assets/logo.svg" alt="HuiNet" width="96" height="96" />

# HuiNet

### Local Agent Network — not another Agent Team

Make heterogeneous agents on your machine **addressable, discoverable, and intention-routable** — without forcing them into one team runtime.

[![License: MIT](https://img.shields.io/badge/license-MIT-111111)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D18-111111?logo=nodedotjs&logoColor=white)](package.json)
[![Local-only](https://img.shields.io/badge/network-127.0.0.1-5B9CFF)](#scope)
[![MCP](https://img.shields.io/badge/MCP-ready-111111)](docs/agent-integration.md)

**English** · [简体中文](README.zh-CN.md)

[Quick start](#quick-start) · [Network vs Team](docs/network-vs-team.md) · [Join network](docs/join-network.md) · [Show HN draft](docs/show-hn.md) · [Adapters](docs/adapters/TEMPLATE.md) · [API](docs/api-reference.md)

</div>

---

Cursor, Claude Code, Codex, Gemini CLI, OpenClaw… already share a laptop — but not a **network plane**.

**HuiNet is the local Agent Network fabric** (switch / ISP metaphor): inventory who is here, publish capability cards, circulate **IntentDocs**, deliver over WS or durable mailbox, and keep a **Shared Plane** of claims / evidence / decisions.

Teams (CrewAI, Claude Agent Teams, LangGraph crews) may form **on top**. HuiNet does not try to be the team.

> Not a model router ([Magpie](https://github.com/yetone/magpie) / CC Switch).  
> Not an Agent Team / role orchestrator.  
> The network underneath: discover · address · deliver · shared cognition.

```
 Cursor session ──┐
 Claude session ──┼──►  HuiNet Hub (127.0.0.1)  ──►  cards · intent · plane · mailbox
 Codex session  ──┘
```

## Like Docker (mental model)

| Docker | HuiNet |
|--------|--------|
| `dockerd` | `huinet start` — Local Hub daemon on `127.0.0.1` |
| `docker` CLI | `huinet` CLI — **control plane** (intent / resolve / deliver / plane / agents) |
| Engine APIs + plugins | HTTP/WS APIs + **MCP tools** (agents join without a new runtime) |
| Docker Desktop | Desktop / browser UI — **monitor dashboard** (read-first; Operate toggle for writes) |

```bash
huinet start                 # daemon
huinet demo                  # seed demo peers + intent → resolve → deliver → plane
huinet ps                    # dashboard snapshot
huinet app                   # optional monitor window
```

## Network vs Team (read this)

| | **Agent Network** (HuiNet) | **Agent Team** (CrewAI / Claude Teams / …) |
|---|---|---|
| Lifespan | Persistent local fabric | Ephemeral squad for one job |
| Core question | Who is reachable? What can they do? | Who leads? Which roles? |
| Metaphor | Switch / local ISP | Org chart |
| Overlay | Optional fan-out / consult | The product itself |

Deep dive + paper citations: **[docs/network-vs-team.md](docs/network-vs-team.md)**.

## Is HuiNet for you?

**Yes, if you…**

- Run **multiple** local agents / sessions and need **discovery + delivery** across them  
- Want **IntentDocs** (goal, constraints, success criteria, required capabilities) to circulate  
- Need a **Shared Plane** agents can cite (claims / evidence / decisions) via MCP  
- Care that everything stays on **`127.0.0.1`**

**Skip it if you…**

- Need a **team runtime** (roles, lead, shared task squad) → Claude Agent Teams / CrewAI / LangGraph  
- Need a **provider / model gateway** → [Magpie](https://github.com/yetone/magpie)  
- Only ever use one chat and never cross tools  

## Quick start

```bash
git clone https://github.com/free-revalution/HuiNet-Network-Core.git
cd HuiNet-Network-Core

npm install
npm run build && npm run build:ui
npm link                     # optional: global `huinet`

huinet start                 # Hub daemon (required)
huinet ps                    # monitor snapshot
huinet app                   # optional dashboard window
# or: open http://127.0.0.1:19527
```

Control via **CLI / MCP**; use the UI to watch peers, intents, and plane.

```bash
huinet app --quit
huinet stop
```

### 30-second CLI

```bash
huinet start
huinet demo                  # works even with zero Cursor/Claude installs
huinet ps
huinet doctor
```

Or step-by-step:

```bash
huinet agents scan
huinet agents connect-all    # real peers, if any
huinet intent publish --goal 'hello network' --capabilities mcp
huinet resolve --capabilities mcp
huinet plane post --kind claim --text 'network is up'
```

<p align="center">
  <img src="docs/assets/dashboard.png" alt="HuiNet dashboard — monitor peers, intents, and plane" width="720" />
</p>

<details>
<summary>Example <code>huinet demo</code> output</summary>

```text
✓ Seeded 3 demo peers
✓ Intent …
✓ Resolve 5 → OpenAI Codex | Demo Coder | Cursor
✓ Delivered to 3 peer(s)
✓ Plane decision …
```

</details>

## What you get

| | |
|---|---|
| **Directory** | Conversation-level peers (Cursor / Claude / Codex sessions) |
| **Agent Cards** | A2A-inspired capability cards + local discovery directory |
| **IntentDocs** | Circulating goals / constraints / success criteria / capability needs |
| **Resolve + deliver** | Capability → candidates; WS live path + MCP mailbox |
| **Shared Plane** | Claims · evidence · decisions (group cognition surface) |
| **Brief / memory** | Pinned working set + `[[wikilinks]]` (feeds the plane) |
| **MCP** | Agents join the network without a new team runtime |

## How it fits

```
┌──────────────┐  MCP / CLI  ┌──────────────────────────┐
│  Agents      │◄───────────►│  Local Hub (daemon)      │
│  (sessions)  │   control   │  discover · intent ·     │
└──────────────┘             │  deliver · shared plane  │
                             └────────────┬─────────────┘
                                          │ observe
                             ┌────────────▼─────────────┐
                             │  Desktop dashboard       │
                             └──────────────────────────┘
```

Optional **team overlays** (consult fan-out, external Crew/Teams) sit above this hub — they are not the product definition.

## MCP snippet

Agents join the control plane via MCP stdio (Hub must be running):

```json
{
  "mcpServers": {
    "huinet": {
      "command": "huinet",
      "args": ["mcp", "serve"]
    }
  }
}
```

Prefer: `huinet mcp install-config --write` (writes a resolved `node …/dist/src/mcp/server.js` entry + `HUINET_HTTP`).

## Data on disk

```
~/.huinet/
  config.json
  inventory.json
  network-access.json
  intents.json
  plane.json
  brief.json
  mailbox.json
  context/memories/…
```

## Scope

| In | Out |
|----|-----|
| Local Agent Network fabric | Replacing Agent Team products |
| Intent / resolve / deliver / plane | Magpie-style model gateways |
| MCP + Agent Cards on localhost | Cloud SaaS / public mesh (for now) |

## Contributing

Prefer **network adapters** (detectors, cards, Intent bridges, plane exporters) over orchestration algorithms. Template: [`docs/adapters/TEMPLATE.md`](docs/adapters/TEMPLATE.md).

```bash
# 60s waist demo (Hub must be running)
bash scripts/demo-network-60s.sh
```

1. `npm test` and `npm run build && npm run build:ui`  
2. Keep Hub on `127.0.0.1` unless the change is explicitly about networking  
3. Update `README.md` **and** `README.zh-CN.md` for user-facing changes  

## Related

| Need | Project |
|------|---------|
| Model / plan pooling | [Magpie](https://github.com/yetone/magpie) |
| Provider switch UI | [CC Switch](https://github.com/farion1231/cc-switch) |
| Agent Team orchestration | CrewAI / Claude Agent Teams / LangGraph |
| Local Agent Network | **HuiNet** (this repo) |

## License

[MIT](LICENSE)
