# Changelog

## 1.0.0 — First public release

Local A2A network runtime for one machine: topology you can see, traffic you can count, last-mile that sticks.

### Highlights
- **Local Hub** on `127.0.0.1:19527` (HTTP) / `:19528` (WS) — discovery, intent, resolve, deliver, traffic ledger, shared plane
- **CLI** — `huinet start|stop|status|demo|doctor|agents|intent|resolve|deliver|traffic|plane|bus|tasks|brief|context|mcp|app|…`
- **MCP access adapter** — `huinet mcp serve` / `install-config` for Cursor, Claude, Codex, …
- **Observer UI** — topology-first desktop/web UI (`huinet app` or `http://127.0.0.1:19527`)
- **Last-mile** — deliver ends in `~/.huinet/lastmile/<id>/WAKE.md` + `inbox.jsonl`
- **Fabric tools** — mailbox, tasks, Fabric Brief, Agent Cards, consult fan-out, JSON Canvas export, context related/wikilinks
- **Inventory** — scan Cursor / Claude Code / Codex / Copilot / Gemini / OpenCode / Windsurf / Kiro / … (+ session nodes)

### Install
- Source: see [INSTALL.md](INSTALL.md)
- GitHub Release assets: npm pack tarball + checksums (tag `v1.0.0`)

### Breaking vs early P2P prototypes
- Cross-machine P2P is not the product core; this release is **localhost fabric only**

---

## Pre-1.0 development notes (internal)

Earlier working titles used `2.x` labels while the product was still private. Public semver starts at **1.0.0**. Condensed history:

- Session nodes, Obsidian-inspired canvas / related memory, consult mode
- Mailbox, fabric tasks, Fabric Brief, Agent Cards
- Electron desktop shell + network canvas
- Full UI control surface + A2A open/close
- CLI auto-start hub, MCP wiring, session import
- Local Agent Fabric rewrite (hub + inventory + context + MCP)
