# Brand & README assets

Style: **flat OSS docs** (MCP / Docker / Traefik-like) — paper background, one blue accent, hairline cards. No AI-poster gradients.

Regenerate diagrams:

```bash
python3 scripts/render-readme-diagrams.py
```

| File | Use |
|------|-----|
| `logo.svg` | Canonical mark |
| `logo-256.png` | Raster / social |
| `logo-tray-white.svg` | White glyph for dark chrome |
| `architecture.png` | README — callable daemon overview |
| `topology.png` | README — local fabric star topology |
| `traffic-cost.png` | README — unicast / fanout / broadcast cost |
| `lastmile.png` | README — deliver → WAKE.md path |
| `dashboard-en.png` | Observer UI screenshot (English) |
| `dashboard-zh.png` | Observer UI screenshot (Chinese) |
| `demo-terminal.txt` | Captured `huinet demo` transcript |

Prefer **PNG** in README embeds. App / dock / tray rasters: `apps/desktop/src-tauri/icons/`.
