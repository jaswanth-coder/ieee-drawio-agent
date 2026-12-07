import express from "express";
import cors from "cors";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ICON_CATALOG, searchIcons } from "../core/icons.js";
import { IEEE_THEMES } from "../core/themes.js";
import { compileSceneToDrawioXml, CoordinateSceneSchema } from "../core/scene.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "../..");
const STUDIO_PUBLIC_DIR = path.resolve(REPO_ROOT, "studio");
const DIAGRAMS_DIR = path.resolve(REPO_ROOT, "diagrams");
const WORKSPACE_DRAWIO_PATH = path.resolve(DIAGRAMS_DIR, "workspace.drawio");
const PREVIEW_PNG_PATH = path.resolve(DIAGRAMS_DIR, "preview.png");

const STARTER_DRAWIO_XML = compileSceneToDrawioXml({
  title: "Live Draw.io Workspace",
  theme: "ieee-blue-slate",
  page: { width: 1000, height: 520, background: "#FFFFFF", math: true },
  groups: [
    {
      id: "grp_live",
      label: "Two-Way Live Draw.io Canvas (Zero Extension · Zero API Key)",
      x: 60,
      y: 70,
      width: 880,
      height: 340,
      accent: "primary",
      dashed: true,
      labelAlign: "left",
    },
  ],
  nodes: [
    {
      id: "n_prompt",
      label: "Your Prompt",
      sublabel: "Exact edits, layout & arrows",
      x: 110,
      y: 190,
      width: 190,
      height: 76,
      role: "block",
      accent: "primary",
      bold: true,
      rounded: true,
    },
    {
      id: "n_engine",
      label: "Coordinate Scene Engine",
      sublabel: "x, y, ports, waypoints & math",
      x: 400,
      y: 190,
      width: 210,
      height: 76,
      role: "block",
      accent: "secondary",
      bold: true,
      rounded: true,
    },
    {
      id: "n_canvas",
      label: "Live draw.io Canvas",
      sublabel: "100% editable · Ctrl+S syncs back",
      x: 700,
      y: 190,
      width: 200,
      height: 76,
      role: "block",
      accent: "highlight",
      bold: true,
      rounded: true,
    },
  ],
  arrows: [
    {
      id: "e1",
      source: "n_prompt",
      target: "n_engine",
      exitX: 1,
      exitY: 0.5,
      entryX: 0,
      entryY: 0.5,
      label: "Natural language",
      labelPosition: 0,
      waypoints: [],
      kind: "data",
      routing: "orthogonal",
    },
    {
      id: "e2",
      source: "n_engine",
      target: "n_canvas",
      exitX: 1,
      exitY: 0.5,
      entryX: 0,
      entryY: 0.5,
      label: "Live SSE push",
      labelPosition: 0,
      waypoints: [],
      kind: "data",
      routing: "orthogonal",
    },
    {
      id: "e3",
      source: "n_canvas",
      target: "n_engine",
      exitX: 0.5,
      exitY: 1,
      entryX: 0.5,
      entryY: 1,
      waypoints: [
        { x: 800, y: 345 },
        { x: 505, y: 345 },
      ],
      label: "Ctrl+S manual edits + PNG visual check",
      labelPosition: 0,
      labelOffset: { x: 0, y: 12 },
      kind: "feedback",
      routing: "orthogonal",
    },
  ],
  texts: [
    {
      id: "t_caption",
      text: "Ready! Tell me what diagram to draw in chat — this canvas updates automatically.",
      x: 110,
      y: 435,
      width: 780,
      height: 32,
      fontSize: 12,
      italic: true,
      bold: false,
      align: "center",
      valign: "middle",
      color: "#374151",
    },
  ],
});

function ensureWorkspaceFile() {
  fs.mkdirSync(DIAGRAMS_DIR, { recursive: true });
  if (!fs.existsSync(WORKSPACE_DRAWIO_PATH)) {
    fs.writeFileSync(WORKSPACE_DRAWIO_PATH, STARTER_DRAWIO_XML, "utf8");
  }
}

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: "25mb" }));

  ensureWorkspaceFile();

  // Connected SSE clients for instant live reload
  const sseClients = new Set<express.Response>();
  let lastSavedXmlByBrowser = "";

  function broadcastWorkspaceUpdate(xml: string, source: "disk" | "browser") {
    const payload = JSON.stringify({
      type: "workspace-updated",
      source,
      mtimeMs: Date.now(),
      xml,
    });
    for (const client of sseClients) {
      client.write(`data: ${payload}\n\n`);
    }
  }

  // Watch diagrams/workspace.drawio for external edits (by the AI agent or VS Code)
  let watchTimer: NodeJS.Timeout | null = null;
  let lastDiskXml = fs.readFileSync(WORKSPACE_DRAWIO_PATH, "utf8");
  try {
    fs.watch(DIAGRAMS_DIR, (_eventType, filename) => {
      if (filename && filename !== "workspace.drawio") return;
      if (watchTimer) clearTimeout(watchTimer);
      watchTimer = setTimeout(() => {
        try {
          if (!fs.existsSync(WORKSPACE_DRAWIO_PATH)) return;
          const xml = fs.readFileSync(WORKSPACE_DRAWIO_PATH, "utf8");
          if (!xml.trim() || xml === lastDiskXml) return;
          lastDiskXml = xml;
          if (xml === lastSavedXmlByBrowser) {
            lastSavedXmlByBrowser = "";
            return;
          }
          broadcastWorkspaceUpdate(xml, "disk");
        } catch {
          // Ignore transient read errors during atomic writes
        }
      }, 120);
    });
  } catch {
    // Fallback if fs.watch is unavailable in a test environment
  }

  // Health & status
  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      service: "ieee-drawio-live-studio",
      mode: "two-way-live-workspace",
      workspaceFile: WORKSPACE_DRAWIO_PATH,
      previewFile: PREVIEW_PNG_PATH,
      iconCount: ICON_CATALOG.length,
    });
  });

  // ── Two-Way Live Workspace Endpoints ────────────────────────────────────────

  // Read current workspace.drawio XML
  app.get("/api/workspace", (_req, res) => {
    ensureWorkspaceFile();
    const xml = fs.readFileSync(WORKSPACE_DRAWIO_PATH, "utf8");
    const stat = fs.statSync(WORKSPACE_DRAWIO_PATH);
    res.json({
      ok: true,
      filePath: WORKSPACE_DRAWIO_PATH,
      mtimeMs: stat.mtimeMs,
      xml,
    });
  });

  // Save XML edited manually by user in draw.io back to diagrams/workspace.drawio
  app.post("/api/workspace", (req, res) => {
    const xml = typeof req.body?.xml === "string" ? req.body.xml : "";
    if (!xml.trim()) {
      res.status(400).json({ error: "Missing xml payload" });
      return;
    }
    ensureWorkspaceFile();
    lastSavedXmlByBrowser = xml;
    lastDiskXml = xml;
    fs.writeFileSync(WORKSPACE_DRAWIO_PATH, xml, "utf8");
    res.json({ ok: true, filePath: WORKSPACE_DRAWIO_PATH, bytes: Buffer.byteLength(xml, "utf8") });
  });

  // Compile a coordinate-precise JSON scene directly into workspace.drawio
  app.post("/api/workspace/scene", (req, res) => {
    try {
      const scene = CoordinateSceneSchema.parse(req.body);
      const xml = compileSceneToDrawioXml(scene);
      ensureWorkspaceFile();
      lastDiskXml = xml;
      fs.writeFileSync(WORKSPACE_DRAWIO_PATH, xml, "utf8");
      broadcastWorkspaceUpdate(xml, "disk");
      res.json({ ok: true, xml });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      res.status(400).json({ error: message });
    }
  });

  // Save rendered PNG snapshot exported by draw.io so the AI agent can visually inspect it
  app.post("/api/workspace/snapshot", (req, res) => {
    const pngBase64 = typeof req.body?.pngBase64 === "string" ? req.body.pngBase64 : "";
    if (!pngBase64) {
      res.status(400).json({ error: "Missing pngBase64" });
      return;
    }
    ensureWorkspaceFile();
    const clean = pngBase64.replace(/^data:image\/\w+;base64,/, "");
    const buf = Buffer.from(clean, "base64");
    fs.writeFileSync(PREVIEW_PNG_PATH, buf);
    res.json({ ok: true, filePath: PREVIEW_PNG_PATH, bytes: buf.length });
  });

  // SSE stream for real-time canvas reload
  app.get("/api/workspace/events", (req, res) => {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();
    res.write(`data: ${JSON.stringify({ type: "connected", filePath: WORKSPACE_DRAWIO_PATH })}\n\n`);

    sseClients.add(res);
    const keepAlive = setInterval(() => {
      res.write(`: ping\n\n`);
    }, 25000);

    req.on("close", () => {
      clearInterval(keepAlive);
      sseClients.delete(res);
    });
  });

  // ── Catalog Endpoints ───────────────────────────────────────────────────────

  app.get("/api/icons", (req, res) => {
    const q = typeof req.query.q === "string" ? req.query.q : "";
    const icons = q ? searchIcons(q, 20) : ICON_CATALOG;
    res.json({ count: icons.length, icons });
  });

  app.get("/api/themes", (_req, res) => {
    res.json({ themes: Object.values(IEEE_THEMES) });
  });

  // Serve Studio web UI (disable caching so updates show immediately)
  app.use(
    "/",
    express.static(STUDIO_PUBLIC_DIR, {
      etag: false,
      lastModified: false,
      setHeaders: (res) => {
        res.setHeader("Cache-Control", "no-store");
      },
    })
  );

  return app;
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const port = Number(process.env.PORT || 3456);
  const app = createApp();
  app.listen(port, () => {
    console.log(`\n🚀 Live Two-Way Draw.io Studio running at http://localhost:${port}`);
    console.log(`   - Fullscreen Live Canvas: http://localhost:${port}/`);
    console.log(`   - Synced .drawio File:    ${WORKSPACE_DRAWIO_PATH}`);
    console.log(`   - Visual Preview PNG:     ${PREVIEW_PNG_PATH}\n`);
  });
}
