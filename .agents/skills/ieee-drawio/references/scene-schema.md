# CoordinateScene JSON Schema Reference

Complete schema for `*.scene.json` files accepted by `/home/jaswanth/draw.io/bin/ieee-drawio`.

## Top-Level Object

| Field | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `title` | `string` | `"Diagram"` | Diagram tab name inside `.drawio` |
| `theme` | `"ieee-blue-slate" \| "ieee-classic" \| "ieee-okabe-ito" \| "ieee-monochrome"` | `"ieee-blue-slate"` | IEEE publication color palette & Times New Roman typography |
| `page` | `{ width, height, background, math }` | `{ width: 1100, height: 680, background: "#FFFFFF", math: true }` | Exact canvas & exported PDF dimensions in px (`math: true` enables MathJax `$$...$$`) |
| `groups` | `SceneGroup[]` | `[]` | Background container boxes (rendered behind nodes) |
| `nodes` | `SceneNode[]` | `[]` | Icons, blocks, storage cylinders, decisions, operators |
| `arrows` | `SceneArrow[]` | `[]` | Connectors with exact ports, waypoints, and label offsets |
| `texts` | `SceneText[]` | `[]` | Standalone titles, MathJax equations, callouts, annotations |

## `groups[]` (Containers)

| Field | Type | Default | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `string` | required | Unique ID (can also be referenced as arrow `source`/`target`) |
| `label` | `string` | `""` | Header title placed at top of container |
| `x`, `y`, `width`, `height` | `number` | required | Bounding box in px |
| `accent` | `"primary" \| "secondary" \| "neutral" \| "highlight" \| "muted"` | `"neutral"` | Theme swatch |
| `dashed` | `boolean` | `true` | Dashed border (`dashPattern=6 4`) |
| `fill`, `stroke` | `string` | theme | Optional hex color override |
| `strokeWidth`, `fontSize` | `number` | theme | Recommend `fontSize: 14` |
| `labelAlign` | `"left" \| "center" \| "right"` | `"left"` | Header alignment |

## `nodes[]` (Icons & Blocks)

| Field | Type | Default | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `string` | required | Unique ID |
| `label` | `string` | required | Main label (`\n` renders as `<br/>`) |
| `sublabel` | `string` | — | Secondary muted line below main label |
| `x`, `y`, `width`, `height` | `number` | required | Bounding box in px |
| `role` | `"block" \| "icon" \| "process" \| "storage" \| "decision" \| "operator" \| "actor"` | `"block"` | Use `"icon"` with `iconId` for stencils |
| `iconId` | `string` | — | Verified ID from `references/icon-catalog.md` |
| `accent` | `"primary" \| "secondary" \| "neutral" \| "highlight" \| "muted"` | `"primary"` | Theme color swatch |
| `labelPlacement` | `"bottom" \| "top" \| "left" \| "right"` | `"bottom"` | Icon label side — place away from all connected arrows! |
| `fontSize`, `sublabelFontSize` | `number` | theme | Recommend `14` and `11.5–12` |
| `bold`, `dashed`, `rounded` | `boolean` | `false, false, true` | Visual styling |
| `fill`, `stroke`, `fontColor`, `strokeWidth` | `string / number` | theme | Optional overrides |
| `extraStyle` | `string` | — | Raw mxGraph style suffix if needed |

## `arrows[]` (Connectors)

| Field | Type | Default | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `string` | required | Unique ID |
| `source`, `target` | `string` | — | Node or group IDs |
| `sourcePoint`, `targetPoint` | `{ x, y }` | — | Optional free coordinates when not attached to a node |
| `exitX`, `exitY`, `entryX`, `entryY` | `number` (`0..1`) | — | Exact port anchors (`0`=left/top, `0.5`=center, `1`=right/bottom) |
| `waypoints` | `{ x, y }[]` | `[]` | Explicit bend points for clean orthogonal routing |
| `label` | `string` | — | Edge label (white halo background applied automatically) |
| `labelPosition` | `number` (`-1..1`) | `0` | `-1` near source, `0` midpoint, `1` near target |
| `labelOffset` | `{ x, y }` | — | Pixel offset from edge anchor (positive `y` shifts down, negative shifts up) |
| `kind` | `"data" \| "control" \| "wireless" \| "feedback" \| "bidirectional"` | `"data"` | `control`/`feedback` = dashed gray; `wireless` = dashed blue; `bidirectional` = double-headed |
| `routing` | `"orthogonal" \| "straight" \| "curved"` | `"orthogonal"` | Edge routing style |
| `color`, `strokeWidth`, `dashed`, `fontSize` | overrides | theme | Recommend `strokeWidth: 1.8–2.2`, `fontSize: 13` |
| `startArrow`, `endArrow` | `string` | `"none"`, `"block"` | Custom mxGraph arrow heads (`classic`, `open`, `oval`, `diamond`, etc.) |

## `texts[]` (Standalone Labels & MathJax)

| Field | Type | Default | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `string` | required | Unique ID |
| `text` | `string` | required | Supports `\n` and MathJax (`$$\mathbf{y} = \mathbf{H}\mathbf{x} + \mathbf{n}$$`) |
| `x`, `y`, `width`, `height` | `number` | required | Bounding box |
| `fontSize` | `number` | `11` | Recommend `13.5–15` |
| `bold`, `italic` | `boolean` | `false` | Typography flags |
| `align`, `valign` | `"left" \| "center" \| "right"`, `"top" \| "middle" \| "bottom"` | `"center"`, `"middle"` | Text alignment |
| `color`, `fill`, `stroke`, `fontFamily` | `string` | `#111827`, `none`, `none`, theme | Optional styling |

## IEEE Themes

- `ieee-blue-slate` — Muted academic navy, teal, and warm amber (default, best overall for color PDFs)
- `ieee-classic` — Conservative deep navy and slate grays
- `ieee-okabe-ito` — Colorblind-safe Okabe-Ito palette for multi-subsystem figures
- `ieee-monochrome` — Strict black, white, and grayscale for B&W print journals
