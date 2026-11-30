# HuiNet Desktop

Monitor dashboard for the local Hub (Docker Desktop analogy).  
**Control plane is CLI / MCP** (`huinet start`, `ps`, `intent`, `resolve`, `plane`, `mcp serve`).

## Run

From the **repo root**:

```bash
npm run build && npm run build:ui
huinet start
huinet app
```

The shell starts the Hub if needed, opens a frameless window, and loads `http://127.0.0.1:19527/`.

```bash
huinet app --quit          # quit desktop
huinet app --quit --stop-hub
huinet app --browser       # debug in system browser
```

## Develop UI only

```bash
cd apps/desktop
npm install                # uses .npmrc Electron mirror when needed
npm run dev                # Vite on :1420
npm run build              # → dist/ (served by Hub)
npm run desktop            # Electron against local main.cjs
```

## Notes

- Default view is **Dashboard** (KPIs + recent intents/plane). Toggle **Operate** for write forms.
- Directory / topology remain for observing peers; bus send & intent publish hide until Operate is on.
- Tauri scaffolding remains under `src-tauri/` for a future native pack; day-to-day shell is Electron.
