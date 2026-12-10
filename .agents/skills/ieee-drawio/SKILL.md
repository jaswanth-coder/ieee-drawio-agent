---
name: ieee-drawio
description: >-
  This skill should be used when the user asks to "create an IEEE diagram",
  "draw a figure for my research paper", "make a draw.io diagram", "create a
  system architecture figure", "draw a Wi-Fi/5G/6G/networking/wireless/block
  diagram", "export a vector PDF figure", or needs publication-grade,
  100% natively editable draw.io diagrams and zero-margin vector PDFs for
  LaTeX papers.
---

# IEEE Publication-Grade draw.io Diagram Engine

Generate crisp, IEEE Transactions-grade, 100% natively editable `.drawio` diagrams and zero-margin vector `.pdf` figures (ready for LaTeX `\includegraphics`) from coordinate-precise JSON scenes.

> **Token-Efficiency Rule:** Never read the TypeScript source code under `/home/jaswanth/draw.io/src/`. Run the prebuilt CLI `/home/jaswanth/draw.io/bin/ieee-drawio` directly from the current workspace (e.g., the user's paper repository).

## Quick Workflow (Research Paper Figures)

1. **Discover icons** (only if unsure of an `iconId`):
   ```bash
   /home/jaswanth/draw.io/bin/ieee-drawio icons wifi
   /home/jaswanth/draw.io/bin/ieee-drawio icons 5g
   ```
   Or consult [`references/icon-catalog.md`](./references/icon-catalog.md) for all 72 verified built-in stencils.

2. **Write a `<name>.scene.json`** directly in the user's paper workspace (e.g., `figures/fig1_arch.scene.json`) using explicit `(x, y, width, height)` coordinates, verified `iconId`s, explicit `labelPlacement`, and explicit arrow ports (`exitX/Y`, `entryX/Y`).

3. **Validate, compile, and export in one command**:
   ```bash
   /home/jaswanth/draw.io/bin/ieee-drawio export figures/fig1_arch.scene.json figures/fig1_arch.pdf --png
   ```
   This validates the JSON (checking for broken IDs, unverified icons, and overlapping nodes), writes `figures/fig1_arch.drawio` (editable), exports `figures/fig1_arch.pdf` (zero-margin vector PDF for LaTeX), and saves `figures/fig1_arch.png` (2× DPI preview).
   - Add `--live` to also push the diagram to the live two-way browser studio at `http://localhost:3456`.

4. **Visually inspect before finishing**:
   Open `figures/fig1_arch.png` with `read_file` to verify zero text/arrow overlaps, balanced whitespace, and crisp typography. Fix coordinates in `.scene.json` and re-run `export` if any overlap appears.

## CLI Reference

Invoke `/home/jaswanth/draw.io/bin/ieee-drawio` from any working directory:

| Command | Purpose |
| :--- | :--- |
| `icons [query] [--category <cat>]` | Search or list the 72 verified draw.io stencils (`communications`, `computing`, `security`, `ai-ml`, `electrical`, `flowchart`) |
| `themes` | List the 4 IEEE themes (`ieee-blue-slate`, `ieee-classic`, `ieee-okabe-ito`, `ieee-monochrome`) |
| `validate <scene.json>` | Check Zod schema, duplicate/missing IDs, icon validity, out-of-bounds nodes, and bounding-box overlaps |
| `compile <scene.json> [out.drawio] [--live]` | Compile JSON scene to editable `.drawio` XML (optionally push to live studio) |
| `export <scene.json\|in.drawio> [out.pdf] [--png] [--live]` | Compile (if JSON) and render zero-margin vector PDF + optional 2× PNG preview |
| `studio status` | Check whether the live two-way browser studio is running on `http://localhost:3456` |

## Minimal Scene JSON Skeleton

```json
{
  "title": "System Architecture",
  "theme": "ieee-blue-slate",
  "page": { "width": 1100, "height": 620, "background": "#FFFFFF", "math": true },
  "groups": [
    { "id": "grp_wlan", "label": "Wi-Fi 7 Multi-Link BSS", "x": 40, "y": 40, "width": 460, "height": 460, "accent": "primary", "dashed": true, "fontSize": 14 }
  ],
  "nodes": [
    { "id": "ap1", "label": "Wi-Fi 7 AP", "sublabel": "MLO (5 & 6 GHz)", "x": 120, "y": 210, "width": 58, "height": 56, "role": "icon", "iconId": "dual_mode_ap", "accent": "primary", "labelPlacement": "bottom", "fontSize": 14, "sublabelFontSize": 12, "bold": true },
    { "id": "ctrl", "label": "RL Scheduler", "sublabel": "DQN / PPO", "x": 620, "y": 204, "width": 160, "height": 68, "role": "block", "accent": "secondary", "fontSize": 14, "sublabelFontSize": 12, "bold": true, "rounded": true }
  ],
  "arrows": [
    { "id": "e1", "source": "ap1", "target": "ctrl", "exitX": 1, "exitY": 0.5, "entryX": 0, "entryY": 0.5, "label": "CSI / Telemetry", "kind": "control", "routing": "orthogonal", "strokeWidth": 1.8, "fontSize": 13 }
  ],
  "texts": [
    { "id": "cap", "text": "Fig. 1. Proposed Wi-Fi 7 MLO system architecture.", "x": 40, "y": 540, "width": 1020, "height": 34, "fontSize": 13.5, "italic": false, "align": "center" }
  ]
}
```

For full field definitions (`waypoints`, `labelOffset`, `sourcePoint`/`targetPoint`, `extraStyle`, etc.), read [`references/scene-schema.md`](./references/scene-schema.md).

## Mandatory IEEE Diagram Quality Rules

Apply these calibrated rules (validated across a 9.1/10 benchmark series) to every figure:

1. **Use Visually Distinct, Verified Icons:** Choose distinct stencils for distinct devices (`wifi_ap`, `dual_mode_ap`, `mesh_ap`, `wlan_controller`, `base_station`, `mobile_ue`, `cell_phone`, `laptop`, `router_flat`, `l2_switch`, `l3_switch`, `firewall`, `server`, `database`). Render `cloud_network` with a light fill + dark outline (`accent: "neutral"` or `"primary"`), never a solid dark blob. Avoid `iot_sensor` (looks like a security camera) unless drawing a literal camera.
2. **Prevent Arrow-Through-Text Overlaps:** Always set `labelPlacement` (`top`, `bottom`, `left`, `right`) on icon nodes so the label sits away from ALL incoming and outgoing arrows (including feedback loops entering from below).
3. **Use Readable IEEE Typography:** Set explicit font sizes so figures remain crisp when scaled to single-column (3.5 in) or double-column (7.16 in) IEEE LaTeX templates:
   - Group headers: `14–15` px
   - Node labels: `14` px (`sublabelFontSize`: `11.5–12` px)
   - Arrow labels: `13` px
   - Equations / MathJax (`$$...$$`): `14` px
   - Bottom figure captions (omit if LaTeX `\caption{}` will be used): `13.5` px
4. **Draw Bold, Spacious Arrows:** Leave ≥ 80–120 px between connected blocks so arrow labels sit cleanly without touching borders. Use `strokeWidth: 1.8` to `2.2` and explicit `exitX`/`exitY`/`entryX`/`entryY` ports.
5. **Align Primary Data Paths:** Place sequential blocks on a shared horizontal or vertical centerline (`y + height/2` equal) so primary links are perfectly straight without unnecessary jogs.
6. **Build Domain-Accurate Structures:** For specialized wireless elements (e.g., an RIS metasurface), draw an outer frame plus a tabularized grid of small patch rectangles, and terminate incoming/outgoing arrows cleanly on the outer frame border.

## LaTeX Inclusion Tip

Because `ieee-drawio export` produces a zero-margin vector PDF sized exactly to `page.width × page.height`, omit redundant bottom captions in the JSON when using LaTeX `\caption{}` and include directly:

```latex
\begin{figure}[t]
  \centering
  \includegraphics[width=\linewidth]{figures/fig1_arch.pdf}
  \caption{System architecture of the proposed Wi-Fi 7 MLO framework.}
  \label{fig:arch}
\end{figure}
```

## Additional Resources

- **Full JSON Schema & Routing Guide:** [`references/scene-schema.md`](./references/scene-schema.md)
- **Complete 72-Icon Catalog (Wi-Fi, 5G/6G, Networking, RF, AI/ML):** [`references/icon-catalog.md`](./references/icon-catalog.md)
- **Working Wi-Fi 7 / Networking Example:** [`examples/wifi7-mlo-system.scene.json`](./examples/wifi7-mlo-system.scene.json)
