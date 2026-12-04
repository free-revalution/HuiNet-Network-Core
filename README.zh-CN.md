<div align="center">

<img src="docs/assets/logo.svg" alt="HuiNet" width="96" height="96" />

# HuiNet

### 本机 A2A 网络运行时 — 拓扑看得见，流量算得清

[![License: MIT](https://img.shields.io/badge/license-MIT-111111)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D18-111111?logo=nodedotjs&logoColor=white)](package.json)
[![Release](https://img.shields.io/github/v/release/free-revalution/HuiNet-Network-Core?display_name=tag&label=release)](https://github.com/free-revalution/HuiNet-Network-Core/releases)
[![Local-only](https://img.shields.io/badge/network-127.0.0.1-5B9CFF)](#快速开始)

[English](README.md) · **简体中文**

[快速开始](#快速开始) · [安装](INSTALL.md) · [Releases](https://github.com/free-revalution/HuiNet-Network-Core/releases) · [API](docs/api-reference.md)

</div>

---

本机已经跑着 Cursor、Claude Code、Codex……各自一座孤岛。  
**HuiNet 把它们连成一张可读的 Agent 对等网**：谁在网上、边怎么走、token 代价多少、消息如何落到每个 Agent 的最后一公里。

它是本机的 **网络腰部（waist）**，不是又一个聊天面板或任务编排器。[A2A](https://a2a-protocol.org/)、[ANP](https://arxiv.org/abs/2508.00007)、[IoA](https://arxiv.org/abs/2505.07176) 的协议灵感被收束在 `127.0.0.1`：**拓扑看清了，才好谈协议。**

<p align="center">
  <img src="docs/assets/architecture.png" alt="本机 Hub：可被项目调用的守护进程" width="760" />
</p>

<p align="center">
  <img src="docs/assets/topology.png" alt="本机对等网拓扑示意" width="760" />
</p>

## 为什么需要它

Agent 工具在一台机器上越来越多，连通性却往往看不见：谁听得见谁、投递有没有落地、一次 fan-out 有多贵。HuiNet 把这层平面做成 **可观测、可操作**：

1. **看见节点** — 扫描 harness 与会话节点；观测面默认是拓扑图，而不是配置清单。
2. **挪动消息** — `intent → resolve → deliver`，并按 `unicast` / `fanout` / `broadcast` 记账。
3. **留下唤醒** — 离线或仅 MCP 的节点仍能收到 `WAKE.md` 与 mailbox（`~/.huinet/lastmile/`）。
4. **只在本机** — Hub 绑定 localhost；MCP 是接入适配器，不是网络本身。

## 过人之处

<table>
<tr>
<td width="50%">

**1. 拓扑优先**  
默认就是节点图。边上的线来自 **真实流量**，不是装饰。图清楚了，IntentDoc / Card 才有地方骑上去。

</td>
<td width="50%">

**2. 流量 ↔ token**  
每次投递按 `unicast` / `fanout` / `broadcast` 记账，带 hops 与诱导 token。`huinet traffic report` 是 UI 账本的 CLI 对照。

</td>
</tr>
<tr>
<td>

**3. 落得住的最后一公里**  
投递最终写进 Agent 可读文件：

`~/.huinet/lastmile/<id>/WAKE.md`  
`inbox.jsonl`

在线节点还可走 bus / mailbox / WS。

</td>
<td>

**4. 可流通的 Intent**  
发布目标 → 按能力 resolve → deliver 到候选。Shared Plane 旁挂 claim / evidence / decision / critique。

</td>
</tr>
</table>

<p align="center">
  <img src="docs/assets/traffic-cost.png" alt="拓扑流量代价条" width="760" />
</p>

<p align="center">
  <img src="docs/assets/lastmile.png" alt="最后一公里投递路径" width="760" />
</p>

## v1.1.0 你拿到什么

| 区域 | 能力 |
|:-----|:-----|
| **Hub** | 发现、Agent Card、Intent / resolve / deliver、流量账本、Shared Plane、last-mile |
| **可嵌入** | `@huinet/network/sdk`、worktree **lease**、结构化 **WAKE v1**、活动 **ledger**、CI **sidecar** |
| **协作面** | Mailbox、任务、Fabric Brief、consult 扇出、JSON Canvas、上下文与关联记忆 |
| **控制面** | CLI（`huinet …`）、MCP（`huinet mcp serve`）、HTTP + WS（`:19527` / `:19528`） |
| **观测面** | 拓扑 / 节点 / 流量 / Intent / Plane — `huinet app` 或浏览器 |
| **清单** | Cursor、Claude Code、Codex、Copilot、Gemini、OpenCode、Windsurf、Kiro…（含会话节点） |

## 快速开始

**最新 Release：** [Releases](https://github.com/free-revalution/HuiNet-Network-Core/releases) · [INSTALL.md](INSTALL.md) · 嵌入说明 [docs/embed.md](docs/embed.md)

```bash
git clone https://github.com/free-revalution/HuiNet-Network-Core.git
cd HuiNet-Network-Core
npm install && npm run build && npm run build:ui
npm link

huinet start
huinet demo                 # 演示节点 + fanout 流量
huinet traffic report       # 按拓扑拆账
open http://127.0.0.1:19527 # 观测面
# 或：huinet app
```

```bash
huinet deliver --to demo-coder,demo-researcher --text 'fanout ping'
# → ~/.huinet/lastmile/<agentId>/WAKE.md
```

MCP 接入：

```bash
huinet mcp install-config --write
# 或让客户端执行：huinet mcp serve
```

常用命令：`huinet doctor` · `huinet agents scan` · `huinet ps` · `huinet intent list` · `huinet plane list`。

<p align="center">
  <img src="docs/assets/dashboard-zh.png" alt="HuiNet 观测面（中文）" width="760" />
</p>

## 怎么跑

| 组件 | 作用 |
|:-----|:-----|
| **Local Hub**（`127.0.0.1:19527`） | 网络守护进程 — 发现、投递、账本、记忆 |
| **CLI / MCP** | 给人与 Agent 客户端用的控制面 |
| **观测 UI** | 只读优先的拓扑与流量地图（`huinet app`） |

**典型回路：** 扫描 / 加入节点 → 发布 Intent → 按能力 resolve → deliver → 看流量与结构化 `WAKE.md` → 钉 Brief 或写 Plane 决策。  
Hub 是腰；桌面、MCP、SDK 是同一张本机网上的脸。见 [网络层 vs 任务组](docs/network-vs-team.md) 与 [嵌入](docs/embed.md)。

## 文档

| | |
|:--|:--|
| [安装](INSTALL.md) | 源码、Release 包、自检 |
| [加入网络](docs/join-network.md) | 节点与适配器 |
| [API](docs/api-reference.md) | HTTP / RPC |
| [Agent 集成](docs/agent-integration.md) | 接到 harness |
| [发布文案](docs/show-hn.md) | Show HN / 中文短帖 / HelloGitHub |
| [开发计划](docs/dev-plan.md) | v1.0 后的 P0–P5 路线 |
| [嵌入](docs/embed.md) | SDK · CI sidecar · egress |
| [战略](docs/strategy-next.md) | Docker 式基建定位 |
| [Changelog](CHANGELOG.md) | 版本说明 |

## License

[MIT](LICENSE)
