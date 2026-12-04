# HelloGitHub 投稿更正（替换旧 P2P 文案）

用于评论或新开 Issue：https://github.com/521xueweihan/HelloGitHub/issues

### 项目地址
https://github.com/free-revalution/HuiNet-Network-Core

### 类别
人工智能

### 项目标题
HuiNet：本机 A2A 网络运行时 — 拓扑看得见，流量算得清

### 项目描述
HuiNet 把同一台机器上的 Cursor / Claude Code / Codex 等连成本地 Agent 对等网：发现节点、按能力投递、用流量账本计量 token 代价，并把消息落到结构化 `WAKE.md` 最后一公里。提供 CLI / MCP / TypeScript SDK，可被其它项目像本地守护进程一样调用。范围限定 `127.0.0.1`。

### 亮点
1. 拓扑优先：边上的线来自真实 traffic（扁平文档风示意图，非 AI 海报）  
2. unicast / fanout / broadcast ↔ token 账本  
3. worktree lease + 活动 ledger，方便多 Agent 同仓协作  
4. `@huinet/network/sdk` + CI sidecar，可嵌入其它仓库  

### 快速体验
```bash
git clone https://github.com/free-revalution/HuiNet-Network-Core.git
cd HuiNet-Network-Core && npm install && npm run build && npm run build:ui && npm link
huinet start && huinet demo && open http://127.0.0.1:19527
```

Release：https://github.com/free-revalution/HuiNet-Network-Core/releases/tag/v1.1.0  

一句话：**拓扑看清了，才好谈协议。**
