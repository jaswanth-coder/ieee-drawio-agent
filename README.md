# IEEE draw.io Agent — Publication-Grade System Model Maker

An agentic system model diagram generator built for **draw.io** (`app.diagrams.net` & `embed.diagrams.net`) that produces **IEEE publication-grade**, **100% natively editable** diagrams from natural-language prompts.

## Architecture
1. **Architect Agent (Gemini 2.5 Flash / Pro)** — Converts a research prompt into a structured Diagram IR (subsystems, nodes, LaTeX math labels, data/control/wireless edges).
2. **Verified draw.io Icon & Stencil Registry** (`src/core/icons.ts`) — 34+ verified built-in draw.io stencils (`mxgraph.networks.*`, `mxgraph.electrical.*`, `mxgraph.flowchart.*`, `mxgraph.basic.*`, etc.) so the agent never hallucinates broken icon names.
3. **Deterministic ELK.js Layout Engine** (`src/core/layout.ts`) — Computes exact coordinates, compound container bounds, caption clearances, and orthogonal edge waypoints.
4. **IEEE Style Compiler** (`src/core/compiler.ts`) — Compiles to native `<mxfile>` XML with `Times New Roman`, MathJax (`math="1"`), 4 IEEE color/print themes (`ieee-blue-slate`, `ieee-classic`, `ieee-okabe-ito`, `ieee-monochrome`), and crisp orthogonal arrows.
5. **Geometry Validator + Multimodal Vision Critic** (`src/core/validator.ts`, `src/core/agent.ts`) — Verifies zero node overlaps and optionally critiques the actual PNG rendered by draw.io using Gemini Vision.

## Quick Start

### 1. Configure Gemini API Key (Optional for demo templates, required for arbitrary prompts)
```bash
cp .env.example .env
# Edit .env and add GEMINI_API_KEY=AIza...
```
*(You can also paste your Gemini API key directly inside the Studio UI or Chrome Extension drawer.)*

### 2. Start the Backend + Embedded draw.io Studio
```bash
npm start
```
Open **http://localhost:3456** in your browser. You will see the **IEEE Agent Studio** sidebar paired directly with the live official **draw.io** editor (`embed.diagrams.net`). Every generated box, icon, arrow, container, and LaTeX formula is 100% editable.

### 3. Use Directly Inside `https://app.diagrams.net` (Chrome Extension)
1. Keep the local backend running (`npm start`).
2. Open Chrome → navigate to `chrome://extensions`.
3. Enable **Developer mode** (top right).
4. Click **Load unpacked** and select `/home/jaswanth/draw.io/extension`.
5. Open **https://app.diagrams.net** — click the **IEEE Diagram Agent** button at the bottom-right to generate and refine editable IEEE diagrams directly onto the live draw.io canvas!

### 4. Run Tests & Generate Sample `.drawio` Files
```bash
npm run build            # TypeScript type-check
npm test                 # Unit + API integration tests
npm run generate:samples # Writes 4 sample IEEE .drawio files into ./samples/
```
