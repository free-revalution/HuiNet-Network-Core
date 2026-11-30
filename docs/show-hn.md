# Show HN draft

Use when posting. Keep the title under ~80 characters; put the story in the first comment.

## Title (pick one)

1. **Show HN: HuiNet – Docker for local AI agents (discover / intent / deliver on localhost)**
2. **Show HN: HuiNet – a local Agent Network fabric, not another Agent Team runtime**
3. **Show HN: HuiNet – localhost hub so Cursor, Claude, and Codex can find and message each other**

Recommended: **#1** (Docker analogy is the fastest mental model on HN).

## First comment (paste after submit)

Hi HN —

HuiNet is a **local Agent Network** (think Docker for AI agents on one machine):

- `huinet start` → hub daemon on `127.0.0.1` (like `dockerd`)
- CLI / MCP → control plane (intent → resolve → deliver → shared plane)
- Desktop / browser → **monitor dashboard** (read-first; not the product center)

It is **not** an Agent Team (CrewAI / Claude Agent Teams) and **not** a model router (Magpie / CC Switch). Those can sit on top. HuiNet is the waist: who is here, what can they do, how do intents circulate.

**Try in ~30s** (works even if you have zero Cursor/Claude installs — it seeds demo peers):

```bash
git clone https://github.com/free-revalution/HuiNet-Network-Core.git
cd HuiNet-Network-Core
npm install && npm run build && npm run build:ui
npm link
huinet start
huinet demo
huinet ps
open http://127.0.0.1:19527
```

Happy to answer questions about Network vs Team, IntentDocs, or the MCP surface.

## Do / Don't

- **Do** post when `main` includes `huinet demo`, dashboard screenshot, and accurate MCP snippet  
- **Do** reply to “how is this different from CrewAI?” with the Network vs Team table  
- **Don't** lead with Electron UI screenshots as the product  
- **Don't** claim multi-machine mesh / cloud SaaS yet (localhost only)
