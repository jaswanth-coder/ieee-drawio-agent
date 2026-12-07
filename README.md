# Live Two-Way draw.io Studio & Coordinate-Precise Scene Engine

A lightweight, **zero-extension**, **zero-API-key** local workspace for creating and iteratively refining **IEEE publication-grade**, **100% natively editable** `draw.io` diagrams directly with an AI coding agent.

Instead of relying on browser extensions or external LLM API keys, your AI agent edits a coordinate-precise JSON scene (`diagrams/workspace.scene.json`) or raw `.drawio` XML (`diagrams/workspace.drawio`) directly on disk, and your open browser tab running the official **draw.io** editor (`embed.diagrams.net`) updates live via Server-Sent Events (SSE). Manual edits you make in `draw.io` sync straight back to disk.

---

## Key Features

- **Full Coordinate-Level Control (`src/core/scene.ts`)**
  - Explicit `(x, y, width, height)` for every container/group, node, icon, and standalone text placeholder.
  - Explicit icon label placement (`top`, `bottom`, `left`, `right`) so arrows never cross through text labels.
  - Explicit arrow anchor ports (`exitX`, `exitY`, `entryX`, `entryY`), orthogonal/straight/curved routing, explicit `<mxPoint>` waypoints, and exact label offsets.
  - Built-in IEEE typography (`Times New Roman`), MathJax (`math="1"`), and 4 publication themes (`ieee-blue-slate`, `ieee-classic`, `ieee-okabe-ito`, `ieee-monochrome`).
- **Verified Built-In draw.io Icon Catalog (`src/core/icons.ts`)**
  - 34+ verified built-in `draw.io` stencils (`access_point`, `router`, `switch`, `laptop`, `mobile_ue`, `base_station`, `cloud_network`, `server`, `database`, `layer_stack`, etc.) so icons never break.
- **Two-Way Live Sync (`src/server/index.ts` + `studio/`)**
  - **Agent → Browser:** Compiling a scene or editing `diagrams/workspace.drawio` pushes the updated XML instantly to the fullscreen `draw.io` canvas over SSE (`/api/workspace/events`).
  - **Browser → Agent:** Dragging boxes, editing labels, or pressing `Ctrl+S` / **Save to Disk** writes your changes back to `diagrams/workspace.drawio` (debounced autosave + explicit save).
  - **Visual Preview Export:** Click **Save Preview PNG** to save a high-DPI PNG (`diagrams/preview.png`) for visual inspection or paper inclusion.
- **Zero Chrome Extension & Zero External API Keys**
  - Runs purely on local Node.js + Express + official `embed.diagrams.net`.

---

## Project Structure

```text
├── diagrams/
│   ├── workspace.scene.json   # Coordinate-precise JSON scene (source of truth for agent edits)
│   └── workspace.drawio       # Live two-way synced native draw.io XML
├── scripts/
│   └── compile-scene.ts       # CLI: compiles workspace.scene.json -> workspace.drawio
├── src/
│   ├── core/
│   │   ├── icons.ts           # 34+ verified draw.io stencil definitions & semantic search
│   │   ├── scene.ts           # Coordinate-precise Scene -> native <mxfile> XML compiler
│   │   ├── schema.ts          # Theme schema definitions
│   │   └── themes.ts          # 4 IEEE publication color & monochrome print themes
│   └── server/
│       └── index.ts           # Local Express server with SSE live-reload & two-way file sync
├── studio/
│   ├── index.html             # Fullscreen official draw.io embed + live sync topbar
│   ├── app.js                 # postMessage draw.io bridge + SSE live reload + autosave
│   └── styles.css             # Studio topbar styling
└── tests/
    └── pipeline.test.ts       # Unit & server integration tests (Vitest)
```

---

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Start the Live Two-Way draw.io Studio
```bash
npm start
```
Open **http://localhost:3456/** in Chrome (or any modern browser). You will see the fullscreen `draw.io` editor synced live to `diagrams/workspace.drawio`.

### 3. Edit & Compile Coordinate-Precise Scenes
Edit `diagrams/workspace.scene.json` (manually or via your AI agent in chat), then run:
```bash
npm run compile:scene
```
This compiles `diagrams/workspace.scene.json` → `diagrams/workspace.drawio`, and the open browser tab updates automatically in real time.

*(You can also open `diagrams/workspace.drawio` directly in VS Code using the **Draw.io Integration** extension `hediet.vscode-drawio`, or drag-and-drop it into https://app.diagrams.net.)*

---

## Server API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Server health, mode, workspace paths, and icon count |
| `GET` | `/api/workspace` | Read current `diagrams/workspace.drawio` XML |
| `POST` | `/api/workspace` | Save edited XML from `draw.io` back to `diagrams/workspace.drawio` |
| `POST` | `/api/workspace/scene` | Compile a `CoordinateScene` JSON payload directly to `workspace.drawio` and broadcast |
| `POST` | `/api/workspace/snapshot` | Save exported PNG snapshot to `diagrams/preview.png` |
| `GET` | `/api/workspace/events` | Server-Sent Events (SSE) stream for instant live canvas updates |
| `GET` | `/api/icons?q=...` | Browse or search verified `draw.io` stencils |
| `GET` | `/api/themes` | List available IEEE themes |

---

## Scripts

```bash
npm start          # Start the live two-way draw.io studio at http://localhost:3456
npm run dev        # Start with tsx watch auto-restart on server changes
npm run compile:scene  # Compile diagrams/workspace.scene.json -> diagrams/workspace.drawio
npm run build      # TypeScript type-check (tsc --noEmit)
npm test           # Run Vitest unit and server integration tests
```
