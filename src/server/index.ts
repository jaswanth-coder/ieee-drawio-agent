import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { ICON_CATALOG, searchIcons } from "../core/icons.js";
import { IEEE_THEMES } from "../core/themes.js";
import { DiagramIRSchema, IEEEColumnModeSchema, IEEEThemeIdSchema } from "../core/schema.js";
import { critiqueDiagramVisual, generateDiagram, refineDiagram } from "../core/agent.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STUDIO_PUBLIC_DIR = path.resolve(__dirname, "../../studio");

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: "15mb" }));

  // Health & status
  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      service: "ieee-drawio-agent",
      hasServerGeminiKey: Boolean(process.env.GEMINI_API_KEY?.trim()),
      defaultModel: process.env.GEMINI_MODEL || "gemini-2.5-flash",
      iconCount: ICON_CATALOG.length,
    });
  });

  // Browse or search verified draw.io icons
  app.get("/api/icons", (req, res) => {
    const q = typeof req.query.q === "string" ? req.query.q : "";
    const icons = q ? searchIcons(q, 20) : ICON_CATALOG;
    res.json({ count: icons.length, icons });
  });

  // Available IEEE publication themes
  app.get("/api/themes", (_req, res) => {
    res.json({ themes: Object.values(IEEE_THEMES) });
  });

  // Generate a new IEEE diagram from prompt
  const GenerateBodySchema = z.object({
    prompt: z.string().min(3),
    theme: IEEEThemeIdSchema.optional(),
    columnMode: IEEEColumnModeSchema.optional(),
    apiKey: z.string().optional(),
    model: z.string().optional(),
  });

  app.post("/api/generate", async (req, res) => {
    try {
      const body = GenerateBodySchema.parse(req.body);
      const result = await generateDiagram(body);
      res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      res.status(400).json({ error: message });
    }
  });

  // Refine an existing diagram (preserving manual structure / iterating)
  const RefineBodySchema = z.object({
    currentIr: DiagramIRSchema,
    instruction: z.string().min(2),
    userXmlContext: z.string().optional(),
    theme: IEEEThemeIdSchema.optional(),
    columnMode: IEEEColumnModeSchema.optional(),
    apiKey: z.string().optional(),
    model: z.string().optional(),
  });

  app.post("/api/refine", async (req, res) => {
    try {
      const body = RefineBodySchema.parse(req.body);
      const result = await refineDiagram(body);
      res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      res.status(400).json({ error: message });
    }
  });

  // Visual critique using rendered PNG from draw.io
  const CritiqueBodySchema = z.object({
    currentIr: DiagramIRSchema,
    pngBase64: z.string().min(20),
    apiKey: z.string().optional(),
    model: z.string().optional(),
  });

  app.post("/api/critique", async (req, res) => {
    try {
      const body = CritiqueBodySchema.parse(req.body);
      const result = await critiqueDiagramVisual(body);
      res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      res.status(400).json({ error: message });
    }
  });

  // Serve Embedded draw.io Studio web UI
  app.use("/", express.static(STUDIO_PUBLIC_DIR));

  return app;
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const port = Number(process.env.PORT || 3456);
  const app = createApp();
  app.listen(port, () => {
    console.log(`\n🚀 IEEE draw.io Agent Studio running at http://localhost:${port}`);
    console.log(`   - Embedded draw.io Studio: http://localhost:${port}/`);
    console.log(`   - API Health:              http://localhost:${port}/api/health`);
    console.log(
      `   - Gemini API Key:          ${process.env.GEMINI_API_KEY ? "Configured (.env)" : "Not set (demo templates active; you can also enter key in UI)"}\n`
    );
  });
}
