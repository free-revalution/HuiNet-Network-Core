<div align="center">

<img src="docs/assets/logo.svg" alt="HuiNet" width="96" height="96" />

# HuiNet

### 本机 Agent 网络 — 不是又一个 Agent 团队编排器

让本机异构 Agent **可发现、可寻址、意图可投递** —— 不必迁入某个 Team runtime。

[![License: MIT](https://img.shields.io/badge/license-MIT-111111)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D18-111111?logo=nodedotjs&logoColor=white)](package.json)
[![Local-only](https://img.shields.io/badge/network-127.0.0.1-5B9CFF)](#范围)
[![MCP](https://img.shields.io/badge/MCP-ready-111111)](docs/agent-integration.md)

[English](README.md) · **简体中文**

[快速开始](#快速开始) · [网络 vs 团队](docs/network-vs-team.md) · [如何入网](docs/join-network.md) · [适配器](docs/adapters/TEMPLATE.md) · [API](docs/api-reference.md)

</div>

---

Cursor、Claude Code、Codex、Gemini CLI、OpenClaw……已经挤在同一台笔记本上，却仍没有一张共同的**网络平面**。

**HuiNet 是本机 Agent Network 织物**（交换机 / 本地 ISP 隐喻）：盘点谁在线、发布能力卡片、流通 **IntentDoc**、经 WS 或持久 mailbox 投递，并维护 claims / evidence / decisions 的 **Shared Plane**。

团队产品（CrewAI、Claude Agent Teams、LangGraph crews）可以建在**上面**。HuiNet 不抢「组队干活」的品类。

> 不是模型路由器（[Magpie](https://github.com/yetone/magpie) / CC Switch）。  
> 不是 Agent Team / 角色编排器。  
> 底下那层网络：发现 · 寻址 · 投递 · 共享认知。

```
 Cursor 会话 ──┐
 Claude 会话 ──┼──►  HuiNet Hub (127.0.0.1)  ──►  cards · intent · plane · mailbox
 Codex 会话  ──┘
```

## 像 Docker 一样理解

| Docker | HuiNet |
|--------|--------|
| `dockerd` | `huinet start` — 本机 Hub 守护进程（`127.0.0.1`） |
| `docker` CLI | `huinet` CLI — **控制面**（intent / resolve / deliver / plane / agents） |
| Engine API + 插件 | HTTP/WS API + **MCP 工具**（Agent 无需迁入新 runtime） |
| Docker Desktop | 桌面 / 浏览器 UI — **监控看板**（默认只读；「操作」开关才显示写入） |

```bash
huinet start
huinet demo                  # 无本机 Agent 也能跑通腰部
huinet ps
huinet app                   # 可选监控窗
```

<p align="center">
  <img src="docs/assets/dashboard.png" alt="HuiNet 看板" width="720" />
</p>

## 网络 vs 团队（必读）

| | **Agent Network**（HuiNet） | **Agent Team**（CrewAI / Claude Teams / …） |
|---|---|---|
| 寿命 | 本机持久织物 | 为一次任务临时成队 |
| 核心问题 | 谁可达？能做什么？ | 谁带队？什么角色？ |
| 隐喻 | 交换机 / 本地 ISP | 组织架构 |
| Overlay | 可选 fan-out | 产品本身 |

论文与分层说明见 **[docs/network-vs-team.md](docs/network-vs-team.md)**。

## 适不适合你

**适合，如果你……**

- 本机有**多个** Agent / 会话，需要跨工具的**发现与投递**  
- 需要可流通的 **IntentDoc**（目标、约束、成功标准、能力需求）  
- 需要 Agent 可引用的 **Shared Plane**（主张 / 证据 / 决策）  
- 坚持一切留在 **`127.0.0.1`**

**请跳过，如果你……**

- 要的是 **Team runtime**（角色、队长、任务班组）→ Claude Agent Teams / CrewAI / LangGraph  
- 要的是 **模型 / 套餐网关** → [Magpie](https://github.com/yetone/magpie)  
- 只用一个对话、从不跨工具  

## 快速开始

```bash
git clone https://github.com/free-revalution/HuiNet-Network-Core.git
cd HuiNet-Network-Core

npm install
npm run build && npm run build:ui
npm link                     # 可选：全局 huinet

huinet start                 # Hub 守护进程（必需）
huinet ps                    # 看板快照
huinet app                   # 可选监控窗
# 或: open http://127.0.0.1:19527
```

**控制走 CLI / MCP**；UI 用来看节点、Intent、Plane。

```bash
huinet start
huinet demo
huinet ps
# MCP: huinet mcp install-config --write   # 或 args: ["mcp","serve"]

huinet app --quit
huinet stop
```

## 你能得到什么

| | |
|---|---|
| **目录** | 对话级节点（Cursor / Claude / Codex 会话） |
| **Agent Cards** | A2A 风格能力卡 + 本机发现目录 |
| **IntentDocs** | 可流通的目标 / 约束 / 成功标准 / 能力需求 |
| **Resolve + deliver** | 能力 → 候选；WS 实时 + MCP mailbox |
| **Shared Plane** | 主张 · 证据 · 决策 |
| **Brief / 记忆** | 钉选工作集 + `[[双向链接]]` |
| **MCP** | 无需迁入新 Team runtime 即可入网 |

## 贡献

优先接受**网络适配器**（detector、Card、Intent 桥、Plane 导出），而不是新的编排算法。

用户可见改动请同时更新 `README.md` 与 `README.zh-CN.md`。

## 相关项目

| 需求 | 项目 |
|------|------|
| 模型 / 套餐池 | [Magpie](https://github.com/yetone/magpie) |
| Provider 切换 | [CC Switch](https://github.com/farion1231/cc-switch) |
| Agent Team 编排 | CrewAI / Claude Agent Teams / LangGraph |
| 本机 Agent Network | **HuiNet**（本仓库） |

## License

[MIT](LICENSE)
