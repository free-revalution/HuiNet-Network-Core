<div align="center">

<a href="https://github.com/free-revalution/HuiNet-Network-Core"><img src="docs/assets/logo.svg" width="96" alt="HuiNet"></a>

# HuiNet

### 本机所有 Agent，一张可读的对等网。拓扑看得见。

**Cursor 跟 Claude Code 说话。Codex 一对多发给研究员。离线节点也能被唤醒。**  
扫描本机上的 Agent，入网你想连的，按账本投递 — hops、token，以及每个 Agent 都能打开的文件。

[![License: MIT](https://img.shields.io/badge/license-MIT-111111)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D18-111111?logo=nodedotjs&logoColor=white)](package.json)
[![Release](https://img.shields.io/github/v/release/free-revalution/HuiNet-Network-Core?display_name=tag&label=release&color=111111)](https://github.com/free-revalution/HuiNet-Network-Core/releases)
[![Local-only](https://img.shields.io/badge/network-127.0.0.1-111111)](#快速开始)
![macOS](https://img.shields.io/badge/macOS-000000?logo=apple&logoColor=white)
![Linux](https://img.shields.io/badge/Linux-FCC624?logo=linux&logoColor=black)
![Windows](https://img.shields.io/badge/Windows-0078D4?logo=windows&logoColor=white)

**[Releases](https://github.com/free-revalution/HuiNet-Network-Core/releases)** · **[安装](INSTALL.md)** · **[API](docs/api-reference.md)** · **[嵌入](docs/embed.md)** · [English](README.md) · **简体中文**

</div>

<p align="center">
  <img src="docs/assets/ui-peers-zh.png" width="900" alt="HuiNet 节点页：本机对等网拓扑，边来自真实流量，详情含最后一公里路径">
</p>

## 适不适合你？

每个 Agent 各自有会话、MCP 接线与收件箱。一台笔记本开五个工具，你仍可能不知道谁听得见谁、投递有没有落地、一次 fan-out 有多贵。HuiNet 把这层收进一个本机 Hub：

- **看见谁在网上**：扫描 harness 与会话节点；观测面默认是拓扑图，不是配置清单。
- **挪动消息**：`intent → resolve → deliver`，按 `unicast` / `fanout` / `broadcast` 记账，带 hops 与诱导 token。
- **留下唤醒**：离线或仅 MCP 的节点仍能收到 `WAKE.md` 与 mailbox（`~/.huinet/lastmile/`）。
- **只在本机**：Hub 绑定 `127.0.0.1`；MCP 是接入适配器，不是网络本身。

适合：同一台机器上跑多个 Agent，并在意谁能跟谁说话。若一个 Agent、原厂套餐就够了，你不需要它。

形态：本机 Hub + CLI + MCP + 观测 UI（`huinet app` 或浏览器）。

## 快速开始

**1 · 安装。** 源码（或从 [Releases](https://github.com/free-revalution/HuiNet-Network-Core/releases) 取包）：

```sh
git clone https://github.com/free-revalution/HuiNet-Network-Core.git
cd HuiNet-Network-Core
npm install && npm run build && npm run build:ui
npm link
```

**2 · 启动 Hub**，种一盘可读的 demo：

```sh
huinet start
huinet demo                 # 演示节点 + fanout 流量
huinet traffic report       # 按拓扑拆账
open http://127.0.0.1:19527 # 观测面
# 或：huinet app
```

**3 · 投递**（对方不在线也会留下唤醒）：

```sh
huinet deliver --to demo-coder --text 'ping'
# → ~/.huinet/lastmile/<agentId>/WAKE.md
```

或用 MCP 作接入适配器：

```sh
huinet mcp install-config --write
# 或让客户端执行：huinet mcp serve
```

常用：`huinet doctor` · `huinet agents scan` · `huinet ps` · `huinet intent list` · `huinet plane list`。

## 支持的 Agent

Cursor · Claude Code · Codex · Copilot · Gemini · OpenCode · Windsurf · Kiro · …（以及库存能扫到的会话节点）

界面只展示本机已安装的；能说 MCP 或调用 Hub HTTP/WS 的，也能入网。见 [Agent 集成](docs/agent-integration.md)。

## 怎么拼在一起

Hub 在 `127.0.0.1:19527`（WS `:19528`）是腰部：发现、Agent Card、intent / resolve / deliver、流量账本、Shared Plane、最后一公里。CLI、MCP、SDK、观测面是同一张本机网上的脸。

<p align="center">
  <img src="docs/assets/architecture.svg" alt="HuiNet 结构：本机 Agent 连到 127.0.0.1:19527 的 Hub，再连到拓扑、流量账本与最后一公里">
</p>

## 它做什么

### 拓扑优先 · 流量算得清

默认就是节点图。边上的线来自 **真实流量**，不是装饰。网络页把 unicast / fanout / broadcast 与 hops、诱导 token 摆在一起 — `huinet traffic report` 是 UI 账本的 CLI 对照。

<p align="center">
  <img src="docs/assets/ui-network.png" width="900" alt="HuiNet 网络页：入网计数、三种发法的代价、最近流量、详情含最后一公里路径">
</p>

| | |
| :-- | :-- |
| **三种发法** | 点对点、一对多、全网广播 — 条越宽，同一内容花的 token 越多 |
| **账本** | 最近事件：拓扑、hops、token |
| **最后一公里** | 详情面板显示选中节点的 `~/.huinet/lastmile/<id>/`；投递写入 `WAKE.md` 与 `inbox.jsonl` |

### 可流通的 Intent

发布目标 → 按能力 resolve → deliver 到候选。Shared Plane 旁挂 claim / evidence / decision / critique。

```sh
huinet intent publish --goal 'summarize the repo' --caps research,write
huinet intent resolve --id <intentId>
huinet deliver --to <agentId> --text '…'
huinet plane list
```

### 嵌入与控制

| | |
| :-- | :-- |
| **SDK** | `@huinet/network/sdk`、worktree lease、结构化 WAKE v1、活动 ledger |
| **CI** | GitHub Actions 用的 sidecar |
| **控制面** | CLI（`huinet …`）、MCP（`huinet mcp serve`）、HTTP + WS |
| **出口** | 可选 A2A HTTP 转发（刻意离开 localhost 时） |

见 [嵌入](docs/embed.md)。

## 文档

| | |
| :-- | :-- |
| **[安装](INSTALL.md)** | 源码、Release 包、自检 |
| **[加入网络](docs/join-network.md)** | 节点与适配器 |
| **[API](docs/api-reference.md)** | HTTP / RPC |
| **[Agent 集成](docs/agent-integration.md)** | 接到 harness |
| **[嵌入](docs/embed.md)** | SDK · CI sidecar · egress |
| **[网络层 vs 任务组](docs/network-vs-team.md)** | 腰部，不是编排器 |
| **[开发计划](docs/dev-plan.md)** | v1.0 后的路线 |
| **[Changelog](CHANGELOG.md)** | 版本说明 |

## License

[MIT](LICENSE)
