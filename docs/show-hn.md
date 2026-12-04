# Launch copy — Show HN + social

Use these after the GitHub **About** description matches the local-fabric story (not P2P).

Repo: https://github.com/free-revalution/HuiNet-Network-Core  
Release: https://github.com/free-revalution/HuiNet-Network-Core/releases/tag/v1.0.0

---

## Show HN

### Title (≤80 chars)

**Show HN: HuiNet – local A2A fabric with topology map and traffic↔token ledger**

### Body (first comment)

Hi HN —

Most “multi-agent” tools on a laptop are either a **team runtime** (roles, lead, one job) or a **model router**. HuiNet is neither.

It is a **localhost Agent-to-Agent network waist**: discover who is on the machine, move messages, and show the cost.

1. **Topology first** — peer map; edges come from real traffic, not decoration  
2. **Traffic ↔ tokens** — every deliver is `unicast` / `fanout` / `broadcast` with hops and induced token cost  
3. **Last-mile that sticks** — `~/.huinet/lastmile/<id>/WAKE.md` + `inbox.jsonl` so offline / MCP peers still wake  
4. **Intent on the fabric** — publish → resolve by capability → deliver; Shared Plane for claims / evidence / decisions  
5. **MCP as access adapter** — agents join without a new team runtime  

Scoped to `127.0.0.1`. Inspired by A2A / ANP / IoA — but you can *see* the topology before debating the protocol.

```bash
git clone https://github.com/free-revalution/HuiNet-Network-Core.git
cd HuiNet-Network-Core
npm install && npm run build && npm run build:ui && npm link
huinet start && huinet demo && huinet traffic report
open http://127.0.0.1:19527   # or: huinet app
```

v1.0.0 tarball: https://github.com/free-revalution/HuiNet-Network-Core/releases/tag/v1.0.0

Happy to dig into last-mile into Cursor/Claude/Codex, or how the ledger classifies fanout cost.

### What *not* to say on HN

- Don’t lead with “revolutionary / decentralized P2P / NAT traversal” (old pitch; product is local fabric now)  
- Don’t frame as CrewAI / Agent Team competitor — say **network under teams**  
- Don’t bury the demo: `huinet demo` + screenshot of topology / traffic in the first hour if possible  

---

## X / Twitter (EN)

**HuiNet v1.0.0** — local A2A network for your laptop.

See who’s on-net → deliver → count traffic↔tokens → land in `WAKE.md`.

Not a team runtime. Not a model gateway. The waist between Cursor / Claude / Codex.

https://github.com/free-revalution/HuiNet-Network-Core

```
huinet start && huinet demo && open http://127.0.0.1:19527
```

---

## 中文短帖（V2EX / 即刻 / 朋友圈 / 小红书口播提纲）

**标题：** HuiNet：本机 Agent 对等网 — 拓扑看得见，流量算得清

本机已经跑着 Cursor、Claude Code、Codex，但它们彼此看不见、投递也不记账。

HuiNet 是本机 **A2A 网络腰部**（不是 Agent Team，也不是模型网关）：

- 拓扑图：边上的线来自真实流量  
- 流量账本：unicast / fanout / broadcast ↔ token  
- 最后一公里：写到 `~/.huinet/lastmile/<id>/WAKE.md`  
- MCP 接入，localhost only  

```bash
huinet start && huinet demo
open http://127.0.0.1:19527
```

仓库：https://github.com/free-revalution/HuiNet-Network-Core  
Release：https://github.com/free-revalution/HuiNet-Network-Core/releases/tag/v1.0.0

一句话：**拓扑看清了，才好谈协议。**

---

## HelloGitHub 更正投稿（替换旧 P2P 文案）

### 项目标题

HuiNet：本机 A2A 网络运行时 — 拓扑看得见，流量算得清

### 项目描述

HuiNet 把同一台机器上的 Cursor / Claude Code / Codex 等连成本地 Agent 对等网：发现节点、按能力投递、用流量账本计量 token 代价，并把消息落到 `WAKE.md` 最后一公里。范围限定 `127.0.0.1`；MCP 是接入适配器，不是网络本身。适合想看清本机 Agent 拓扑与投递成本的开发者。

### 亮点

1. 拓扑优先观测面：边来自真实 traffic，不是装饰  
2. `unicast` / `fanout` / `broadcast` 流量 ↔ token 账本  
3. last-mile 持久化：`WAKE.md` + mailbox，离线也能唤醒  
4. Intent → resolve → deliver + Shared Plane；CLI / MCP / 桌面一体  

### 声明

v1.0.0 起产品定位为本机 local fabric；早期 P2P / 跨网通信原型已不是当前主叙事。
