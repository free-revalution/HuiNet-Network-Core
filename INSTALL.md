# Install

## Requirements

- Node.js >= 18
- npm

## Option A — from GitHub Release (v1.0.0+)

Download the npm pack tarball from [Releases](https://github.com/free-revalution/HuiNet-Network-Core/releases):

```bash
# example — replace with the asset name from the release page
curl -fsSL -O https://github.com/free-revalution/HuiNet-Network-Core/releases/download/v1.0.0/huinet-network-1.0.0.tgz
shasum -a 256 -c SHA256SUMS   # if you also downloaded the checksum file
npm install -g ./huinet-network-1.0.0.tgz
huinet --version
```

Or install from a checked-out tag:

```bash
git clone --branch v1.0.0 https://github.com/free-revalution/HuiNet-Network-Core.git
cd HuiNet-Network-Core
npm install && npm run build && npm run build:ui
npm link
```

> **Releases vs Packages:** downloadable builds ship on **GitHub Releases** (tarball + checksums). Public npm / GitHub Packages publish can follow; this project is source-first today.

## Option B — from source (latest main)

```bash
git clone https://github.com/free-revalution/HuiNet-Network-Core.git
cd HuiNet-Network-Core
npm install
npm run build
npm run build:ui
npm link
```

## Verify

```bash
huinet start
huinet doctor
huinet demo
huinet traffic report
huinet agents scan
curl -s http://127.0.0.1:19527/api/health
huinet stop
```

## Desktop UI

```bash
huinet start
huinet app                 # Electron shell (macOS Dock uses HuiNet icon)
# or open http://127.0.0.1:19527
```

Optional Tauri packaging:

```bash
cd apps/desktop
npm install
npm run tauri build
```

## MCP

```bash
huinet mcp install-config --write
# or point your client at: huinet mcp serve
```

## Embed in another project / CI

```bash
# from a HuiNet checkout
npm run sidecar          # ephemeral hub → deliver → ledger → audit
```

Application code:

```ts
import { createHuiNetClient } from '@huinet/network/sdk';
```

Details: [docs/embed.md](docs/embed.md).
