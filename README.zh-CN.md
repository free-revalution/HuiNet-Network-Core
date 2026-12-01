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

本机已经跑着 Cursor、Claude Code、Codex…  
**HuiNet 把它们连成一张可读的 Agent 对等网**：谁在网上、边怎么走、代价多少、消息如何落到每个 Agent 的最后一公里。

<p align="center">
  <img src="docs/assets/topology.png" alt="本机对等网拓扑示意" width="760" />
</p>

## 过人之处

<table>
<tr>
<td width="50%">

**1. 拓扑优先**  
默认就是节点图。边上的线来自 **真实流量**，不是装饰。

</td>
<td width="50%">

**2. 流量 ↔ token**  
每次投递按 `unicast` / `fanout` / `broadcast` 记账，带 hops 与诱导 token。

</td>
</tr>
<tr>
<td>

**3. 落得住的最后一公里**  
投递最终写进 Agent 可读文件：

`~/.huinet/lastmile/<id>/WAKE.md`  
`inbox.jsonl`

</td>
<td>

**4. 可流通的 Intent**  
发布目标 → 按能力 resolve → deliver 到候选。Card / IntentDoc 骑在已经看得见的网络上。

</td>
</tr>
</table>

<p align="center">
  <img src="docs/assets/traffic-cost.png" alt="拓扑流量代价条" width="760" />
</p>

<p align="center">
  <img src="docs/assets/lastmile.png" alt="最后一公里投递路径" width="760" />
</p>

## 快速开始

**v1.0.0** 可下载包见 [Releases](https://github.com/free-revalution/HuiNet-Network-Core/releases) · 完整步骤见 [INSTALL.md](INSTALL.md)

```bash
git clone https://github.com/free-revalution/HuiNet-Network-Core.git
cd HuiNet-Network-Core
npm install && npm run build && npm run build:ui
npm link

huinet start
huinet demo                 # 演示节点 + fanout 流量
huinet traffic report       # 按拓扑拆账
open http://127.0.0.1:19527 # 观测面
```

```bash
huinet deliver --to demo-coder,demo-researcher --text 'fanout ping'
# → ~/.huinet/lastmile/<agentId>/WAKE.md
```

MCP 接入：

```bash
huinet mcp install-config --write
```

<p align="center">
  <img src="docs/assets/dashboard-zh.png" alt="HuiNet 观测面（中文）" width="760" />
</p>

## 怎么跑

| 组件 | 作用 |
|:-----|:-----|
| **Local Hub**（`127.0.0.1:19527`） | 网络守护进程 — 发现、投递、账本 |
| **CLI / MCP** | 控制面 |
| **观测 UI** | 只读优先的拓扑与流量地图 |

```
 Cursor · Claude · Codex  ──►  Local Hub  ──►  拓扑 · 流量 · last-mile
                               127.0.0.1         Intent · Cards · Shared Plane
```

灵感来自 [A2A](https://a2a-protocol.org/) · [ANP](https://arxiv.org/abs/2508.00007) · [IoA](https://arxiv.org/abs/2505.07176)，范围限定本机。

## 文档

| | |
|:--|:--|
| [加入网络](docs/join-network.md) | 节点与适配器 |
| [API](docs/api-reference.md) | HTTP / RPC |
| [Agent 集成](docs/agent-integration.md) | 接到 harness |
| [Show HN 草稿](docs/show-hn.md) | 短文案 |

## License

[MIT](LICENSE)
