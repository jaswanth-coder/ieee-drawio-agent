import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { ICON_CATALOG, ICON_BY_ID, searchIcons } from "../src/core/icons.js";
import { IEEE_THEMES } from "../src/core/themes.js";
import {
  compileSceneToDrawioXml,
  CoordinateSceneSchema,
  type CoordinateScene,
} from "../src/core/scene.js";

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const WORKSPACE_DRAWIO = path.resolve(REPO_ROOT, "diagrams/workspace.drawio");
const WORKSPACE_SCENE = path.resolve(REPO_ROOT, "diagrams/workspace.scene.json");

function printUsage(): void {
  console.log(`ieee-drawio — Token-efficient CLI for IEEE publication-grade draw.io diagrams

Usage:
  ieee-drawio icons [query] [--category <cat>]   List or search verified draw.io icons
  ieee-drawio themes                             List available IEEE publication themes
  ieee-drawio validate <scene.json>              Validate schema, IDs, icons & overlap checks
  ieee-drawio compile <scene.json> [out.drawio] [--live]
                                                 Compile JSON scene -> editable .drawio XML
  ieee-drawio export <scene.json|in.drawio> [out.pdf] [--png] [--live]
                                                 Compile (if JSON) & export zero-margin vector PDF (+ optional PNG)
  ieee-drawio studio status                      Check if live two-way studio is running on :3456
`);
}

interface LintResult {
  errors: string[];
  warnings: string[];
}

function lintScene(scene: CoordinateScene): LintResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const allIds = new Set<string>();
  const registerId = (id: string, kind: string) => {
    if (allIds.has(id)) errors.push(`Duplicate ID "${id}" (${kind})`);
    allIds.add(id);
  };

  for (const g of scene.groups) registerId(g.id, "group");
  for (const n of scene.nodes) registerId(n.id, "node");
  for (const t of scene.texts) registerId(t.id, "text");
  for (const a of scene.arrows) registerId(a.id, "arrow");

  const nodeAndGroupIds = new Set([
    ...scene.groups.map((g) => g.id),
    ...scene.nodes.map((n) => n.id),
  ]);

  // Check icon IDs
  for (const n of scene.nodes) {
    if (n.iconId && !ICON_BY_ID.has(n.iconId.trim().toLowerCase())) {
      const suggestion = searchIcons(n.iconId, 2).map((i) => i.id).join(", ");
      warnings.push(
        `Node "${n.id}" uses unverified iconId "${n.iconId}" (will fallback). Suggested: ${suggestion || "run 'ieee-drawio icons'"}`
      );
    }
    if (n.x < 0 || n.y < 0 || n.x + n.width > scene.page.width || n.y + n.height > scene.page.height) {
      warnings.push(
        `Node "${n.id}" (${n.x},${n.y} ${n.width}x${n.height}) extends outside page (${scene.page.width}x${scene.page.height})`
      );
    }
  }

  // Check arrow endpoints
  for (const a of scene.arrows) {
    if (a.source && !nodeAndGroupIds.has(a.source)) {
      errors.push(`Arrow "${a.id}" references missing source "${a.source}"`);
    }
    if (a.target && !nodeAndGroupIds.has(a.target)) {
      errors.push(`Arrow "${a.id}" references missing target "${a.target}"`);
    }
    if (!a.source && !a.sourcePoint) {
      errors.push(`Arrow "${a.id}" has neither source nor sourcePoint`);
    }
    if (!a.target && !a.targetPoint) {
      errors.push(`Arrow "${a.id}" has neither target nor targetPoint`);
    }
  }

  // Pairwise node bounding-box overlap check (ignore tiny decorative overlays if one is inside another)
  for (let i = 0; i < scene.nodes.length; i++) {
    for (let j = i + 1; j < scene.nodes.length; j++) {
      const a = scene.nodes[i];
      const b = scene.nodes[j];
      const ox = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
      if (ox > 4 && oy > 4) {
        // Skip warning if one box fully contains the other (intentional nested structure like RIS grid)
        const aContainsB = a.x <= b.x && a.y <= b.y && a.x + a.width >= b.x + b.width && a.y + a.height >= b.y + b.height;
        const bContainsA = b.x <= a.x && b.y <= a.y && b.x + b.width >= a.x + a.width && b.y + b.height >= a.y + a.height;
        if (!aContainsB && !bContainsA) {
          warnings.push(`Nodes "${a.id}" and "${b.id}" overlap by ${Math.round(ox)}x${Math.round(oy)}px`);
        }
      }
    }
  }

  return { errors, warnings };
}

function buildViewerHtml(xml: string, width: number, height: number): string {
  const config = JSON.stringify({
    highlight: "#0000ff",
    nav: false,
    resize: true,
    lightbox: false,
    xml,
  });
  const escapedAttr = config
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    @page { size: ${width}px ${height}px; margin: 0; }
    html, body {
      margin: 0;
      padding: 0;
      width: ${width}px;
      height: ${height}px;
      background: #ffffff;
      overflow: hidden;
    }
    .mxgraph {
      width: ${width}px;
      height: ${height}px;
    }
  </style>
</head>
<body>
  <div class="mxgraph" style="max-width:100%;" data-mxgraph="${escapedAttr}"></div>
  <script src="https://viewer.diagrams.net/js/viewer-static.min.js"></script>
</body>
</html>`;
}

async function renderDrawio(
  drawioPath: string,
  pdfPath: string,
  pngPath?: string
): Promise<{ width: number; height: number }> {
  const xml = fs.readFileSync(drawioPath, "utf8");
  const wMatch = xml.match(/pageWidth="([0-9.]+)"/);
  const hMatch = xml.match(/pageHeight="([0-9.]+)"/);
  const width = Math.ceil(Number(wMatch?.[1] || 1200));
  const height = Math.ceil(Number(hMatch?.[1] || 700));
  const html = buildViewerHtml(xml, width, height);

  const server = http.createServer((_req, res) => {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(html);
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
  const addr = server.address();
  const port = typeof addr === "object" && addr ? addr.port : 0;

  fs.mkdirSync(path.dirname(pdfPath), { recursive: true });
  if (pngPath) fs.mkdirSync(path.dirname(pngPath), { recursive: true });

  const baseFlags = [
    "--headless=new",
    "--disable-gpu",
    "--no-sandbox",
    "--virtual-time-budget=12000",
    `--window-size=${width},${height}`,
  ];

  try {
    await execFileAsync("google-chrome", [
      ...baseFlags,
      "--no-pdf-header-footer",
      `--print-to-pdf=${pdfPath}`,
      `http://127.0.0.1:${port}/`,
    ]);
    if (pngPath) {
      await execFileAsync("google-chrome", [
        ...baseFlags,
        `--screenshot=${pngPath}`,
        "--force-device-scale-factor=2",
        `http://127.0.0.1:${port}/`,
      ]);
    }
  } finally {
    server.close();
  }

  return { width, height };
}

async function syncToLiveStudio(sceneRaw: string, xml: string): Promise<string> {
  fs.mkdirSync(path.dirname(WORKSPACE_DRAWIO), { recursive: true });
  fs.writeFileSync(WORKSPACE_SCENE, sceneRaw, "utf8");
  fs.writeFileSync(WORKSPACE_DRAWIO, xml, "utf8");
  try {
    const res = await fetch("http://127.0.0.1:3456/api/workspace", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ xml }),
      signal: AbortSignal.timeout(1500),
    });
    if (res.ok) return "pushed to live studio (http://localhost:3456)";
  } catch {
    // Studio server not running; disk workspace file still updated
  }
  return `updated ${WORKSPACE_DRAWIO} (studio server not running)`;
}

function parseFlags(args: string[]): { positional: string[]; flags: Set<string>; kv: Map<string, string> } {
  const positional: string[] = [];
  const flags = new Set<string>();
  const kv = new Map<string, string>();
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--category" && args[i + 1]) {
      kv.set("category", args[++i]);
    } else if (arg.startsWith("--")) {
      flags.add(arg);
    } else {
      positional.push(arg);
    }
  }
  return { positional, flags, kv };
}

async function main(): Promise<void> {
  const [cmd, ...rest] = process.argv.slice(2);
  if (!cmd || cmd === "-h" || cmd === "--help") {
    printUsage();
    return;
  }

  const { positional, flags, kv } = parseFlags(rest);

  if (cmd === "icons") {
    const query = positional.join(" ").trim();
    const cat = kv.get("category")?.toLowerCase();
    let list = query ? searchIcons(query, 25) : ICON_CATALOG;
    if (cat) list = list.filter((i) => i.category === cat);
    console.log(`Found ${list.length} verified draw.io icons (total catalog: ${ICON_CATALOG.length}):`);
    for (const i of list) {
      console.log(`  ${i.id.padEnd(20)} [${i.category.padEnd(14)}] ${i.defaultWidth}x${i.defaultHeight}  ${i.name}`);
    }
    return;
  }

  if (cmd === "themes") {
    for (const t of Object.values(IEEE_THEMES)) {
      console.log(`  ${t.id.padEnd(18)} ${t.name} — ${t.description}`);
    }
    return;
  }

  if (cmd === "studio") {
    try {
      const res = await fetch("http://127.0.0.1:3456/api/health", { signal: AbortSignal.timeout(1500) });
      const data = await res.json();
      console.log(`Studio RUNNING at http://localhost:3456 (${JSON.stringify(data)})`);
    } catch {
      console.log(`Studio NOT running. Start it with: cd ${REPO_ROOT} && npm start`);
    }
    return;
  }

  if (cmd === "validate") {
    const scenePath = path.resolve(positional[0] || WORKSPACE_SCENE);
    const raw = fs.readFileSync(scenePath, "utf8");
    const parsed = CoordinateSceneSchema.parse(JSON.parse(raw));
    const { errors, warnings } = lintScene(parsed);
    console.log(
      `Schema OK: ${scenePath} (${parsed.groups.length} groups, ${parsed.nodes.length} nodes, ${parsed.arrows.length} arrows, ${parsed.texts.length} texts)`
    );
    for (const w of warnings) console.log(`  WARN: ${w}`);
    for (const e of errors) console.error(`  ERROR: ${e}`);
    if (errors.length > 0) process.exit(1);
    return;
  }

  if (cmd === "compile") {
    const scenePath = path.resolve(positional[0] || WORKSPACE_SCENE);
    const outPath = path.resolve(
      positional[1] || scenePath.replace(/\.scene\.json$|\.json$/, ".drawio")
    );
    const raw = fs.readFileSync(scenePath, "utf8");
    const parsed = CoordinateSceneSchema.parse(JSON.parse(raw));
    const { errors, warnings } = lintScene(parsed);
    for (const w of warnings) console.log(`  WARN: ${w}`);
    if (errors.length > 0) {
      for (const e of errors) console.error(`  ERROR: ${e}`);
      process.exit(1);
    }
    const xml = compileSceneToDrawioXml(parsed);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, xml, "utf8");
    console.log(
      `Compiled ${outPath} (${parsed.groups.length} groups, ${parsed.nodes.length} nodes, ${parsed.arrows.length} arrows, ${parsed.texts.length} texts)`
    );
    if (flags.has("--live")) {
      console.log(`Live sync: ${await syncToLiveStudio(raw, xml)}`);
    }
    return;
  }

  if (cmd === "export") {
    const inArg = positional[0];
    if (!inArg) {
      console.error("Usage: ieee-drawio export <scene.json|in.drawio> [out.pdf] [--png] [--live]");
      process.exit(1);
    }
    const inPath = path.resolve(inArg);
    let drawioPath = inPath;

    if (inPath.endsWith(".json")) {
      const raw = fs.readFileSync(inPath, "utf8");
      const parsed = CoordinateSceneSchema.parse(JSON.parse(raw));
      const { errors, warnings } = lintScene(parsed);
      for (const w of warnings) console.log(`  WARN: ${w}`);
      if (errors.length > 0) {
        for (const e of errors) console.error(`  ERROR: ${e}`);
        process.exit(1);
      }
      const xml = compileSceneToDrawioXml(parsed);
      drawioPath = inPath.replace(/\.scene\.json$|\.json$/, ".drawio");
      fs.mkdirSync(path.dirname(drawioPath), { recursive: true });
      fs.writeFileSync(drawioPath, xml, "utf8");
      console.log(`Compiled ${drawioPath}`);
      if (flags.has("--live")) {
        console.log(`Live sync: ${await syncToLiveStudio(raw, xml)}`);
      }
    }

    const pdfPath = path.resolve(
      positional[1] || drawioPath.replace(/\.drawio$/, ".pdf")
    );
    const pngPath = flags.has("--png") ? pdfPath.replace(/\.pdf$/, ".png") : undefined;

    const { width, height } = await renderDrawio(drawioPath, pdfPath, pngPath);
    const pdfKb = (fs.statSync(pdfPath).size / 1024).toFixed(1);
    console.log(`Exported PDF: ${pdfPath} (${pdfKb} KB, ${width}x${height}px)`);
    if (pngPath) {
      const pngKb = (fs.statSync(pngPath).size / 1024).toFixed(1);
      console.log(`Exported PNG: ${pngPath} (${pngKb} KB)`);
    }
    return;
  }

  console.error(`Unknown command: ${cmd}`);
  printUsage();
  process.exit(1);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
