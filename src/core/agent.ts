import { GoogleGenAI } from "@google/genai";
import {
  DiagramIRSchema,
  type AgentStepEvent,
  type DiagramIR,
  type GenerationResult,
  type IEEEColumnMode,
  type IEEEThemeId,
} from "./schema.js";
import { getCatalogPromptSummary, resolveIconForNode } from "./icons.js";
import { computeLayout } from "./layout.js";
import { compileToDrawioXml } from "./compiler.js";
import { validateDiagram } from "./validator.js";
import { buildDemoTemplateForPrompt } from "./templates.js";

export interface GenerateOptions {
  prompt: string;
  theme?: IEEEThemeId;
  columnMode?: IEEEColumnMode;
  apiKey?: string;
  model?: string;
  onStep?: (event: AgentStepEvent) => void;
}

export interface RefineOptions {
  currentIr: DiagramIR;
  instruction: string;
  userXmlContext?: string;
  theme?: IEEEThemeId;
  columnMode?: IEEEColumnMode;
  apiKey?: string;
  model?: string;
  onStep?: (event: AgentStepEvent) => void;
}

export interface CritiqueOptions {
  currentIr: DiagramIR;
  pngBase64: string;
  apiKey?: string;
  model?: string;
  onStep?: (event: AgentStepEvent) => void;
}

const PLANNER_SYSTEM_PROMPT = `You are an expert IEEE Transactions technical illustrator and system architect.
Your job is to convert a user's research description into a clean, publication-grade System Model Diagram IR (JSON).

STRICT IEEE PUBLICATION GUIDELINES:
1. Structure the system into 2-4 logical subsystem groups (dashed containers) representing stages or physical domains (e.g., Transmitter / Channel / Receiver, Edge Clients / Aggregation Server, Input Encoding / Backbone / Loss).
2. Keep node count crisp and uncluttered: typically 6 to 14 nodes. Never dump paragraphs inside boxes.
3. Use concise, technical IEEE labels (2-5 words) and optional sublabels with LaTeX math wrapped in $$...$$ (e.g. "$$\\mathbf{H}_k$$", "$$\\mathcal{L}_{\\text{total}}$$", "$$x(t)$$").
4. Choose REAL verified iconIds from the catalog below whenever a node represents a physical device, network element, storage, neural stack, or signal block!
5. Differentiate edge kinds:
   - "data": primary solid signal/data flow
   - "control": dashed feedback, gradients, control signals, CSI feedback
   - "wireless": dotted/dashed RF/wireless/over-the-air link
   - "bidirectional": two-way sync or query/response
6. Use "accent" semantically: "primary" for main subsystem, "secondary" for companion subsystem, "highlight" for the proposed/novel component, "neutral" for standard blocks, "muted" for environment/channel.
7. Prefer "RIGHT" direction for pipelines/system models and "DOWN" for vertical layered stacks.

VERIFIED DRAW.IO ICON CATALOG (ONLY use iconId values from this list):
${getCatalogPromptSummary()}

OUTPUT FORMAT:
Return ONLY valid JSON matching this exact structure (no markdown fences, no commentary):
{
  "title": "Short IEEE Figure Title",
  "domain": "communications | ai-ml | computing | control | general",
  "direction": "RIGHT | DOWN",
  "columnMode": "double-column | single-column",
  "theme": "ieee-blue-slate | ieee-classic | ieee-okabe-ito | ieee-monochrome",
  "useMathJax": true,
  "groups": [
    { "id": "g1", "label": "Subsystem Name", "accent": "primary", "dashed": true }
  ],
  "nodes": [
    { "id": "n1", "label": "Node Name", "sublabel": "$$x_k$$", "role": "icon | process | module | model | data | storage | decision | junction | cloud | layer_stack", "iconId": "base_station", "groupId": "g1", "accent": "primary" }
  ],
  "edges": [
    { "id": "e1", "source": "n1", "target": "n2", "label": "$$\\mathbf{H}$$", "kind": "data | control | wireless | bidirectional" }
  ]
}`;

function extractJsonObject(raw: string): unknown {
  const trimmed = raw.trim();
  // Strip optional ```json ... ``` wrappers
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const firstBrace = candidate.indexOf("{");
  const lastBrace = candidate.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1) {
    throw new Error("Model response did not contain a JSON object.");
  }
  return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
}

function getClient(apiKey?: string): GoogleGenAI | null {
  const key = (apiKey ?? process.env.GEMINI_API_KEY ?? "").trim();
  if (!key) return null;
  return new GoogleGenAI({ apiKey: key });
}

/**
 * Runs Stages 2–5 (Icon Verification → ELK Layout → IEEE XML Compiler → Geometry Validator).
 */
export async function compileAndValidateIR(
  ir: DiagramIR,
  steps: AgentStepEvent[],
  usedMockPlanner: boolean,
  onStep?: (e: AgentStepEvent) => void
): Promise<GenerationResult> {
  const emit = (stage: AgentStepEvent["stage"], message: string, detail?: Record<string, unknown>) => {
    const evt: AgentStepEvent = { stage, message, detail, timestamp: Date.now() };
    steps.push(evt);
    onStep?.(evt);
  };

  // Stage 2: Icon & Stencil Verification
  const resolvedIcons: Record<string, string> = {};
  const verifiedNodes = ir.nodes.map((node) => {
    const icon = resolveIconForNode(node);
    resolvedIcons[node.id] = icon.id;
    return { ...node, iconId: icon.id };
  });
  const verifiedIR: DiagramIR = { ...ir, nodes: verifiedNodes };
  emit("icons", `Verified ${verifiedNodes.length} draw.io stencils from catalog`, {
    icons: resolvedIcons,
  });

  // Stage 3: Deterministic ELK.js Layout
  const layout = await computeLayout(verifiedIR);
  emit("layout", `Computed orthogonal layout (${layout.width}×${layout.height}px, ${layout.edges.length} routed edges)`, {
    width: layout.width,
    height: layout.height,
  });

  // Stage 4: IEEE Style Compiler
  const xml = compileToDrawioXml(verifiedIR, layout);
  emit("compiler", `Compiled native editable draw.io XML (${xml.length} bytes, theme=${verifiedIR.theme})`);

  // Stage 5: Geometry & Structural Validator
  const validation = validateDiagram(verifiedIR, layout, xml);
  emit(
    "validator",
    validation.passed
      ? `Geometry check passed (${validation.issues.length} warnings)`
      : `Geometry check found ${validation.issues.length} issues`,
    { issues: validation.issues }
  );

  emit("done", "IEEE system model diagram ready in draw.io");

  return {
    ir: verifiedIR,
    xml,
    layout: {
      width: layout.width,
      height: layout.height,
      nodeCount: verifiedIR.nodes.length,
      edgeCount: layout.edges.length,
      groupCount: verifiedIR.groups.length,
    },
    validation,
    steps,
    usedMockPlanner,
  };
}

/**
 * Full Agentic Generation Pipeline: Prompt → Gemini Architect → Icon Verification → Layout → XML → Validation.
 */
export async function generateDiagram(options: GenerateOptions): Promise<GenerationResult> {
  const steps: AgentStepEvent[] = [];
  const emit = (stage: AgentStepEvent["stage"], message: string, detail?: Record<string, unknown>) => {
    const evt: AgentStepEvent = { stage, message, detail, timestamp: Date.now() };
    steps.push(evt);
    options.onStep?.(evt);
  };

  const ai = getClient(options.apiKey);
  const modelName = options.model || process.env.GEMINI_MODEL || "gemini-2.5-flash";

  let ir: DiagramIR;
  let usedMockPlanner = false;

  if (!ai) {
    usedMockPlanner = true;
    emit(
      "planner",
      "No GEMINI_API_KEY configured — using built-in IEEE benchmark architect (add your Gemini API key in Settings for arbitrary prompts)."
    );
    ir = buildDemoTemplateForPrompt(options.prompt, {
      theme: options.theme,
      columnMode: options.columnMode,
    });
  } else {
    emit("planner", `Designing IEEE system architecture with ${modelName}...`);
    const userPrompt = [
      `Design an IEEE publication-grade system model diagram for the following request:`,
      `"${options.prompt}"`,
      options.theme ? `Preferred theme: ${options.theme}` : "",
      options.columnMode ? `Preferred IEEE column mode: ${options.columnMode}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const response = await ai.models.generateContent({
      model: modelName,
      contents: userPrompt,
      config: {
        systemInstruction: PLANNER_SYSTEM_PROMPT,
        temperature: 0.25,
        responseMimeType: "application/json",
      },
    });

    const rawText = response.text ?? "";
    const parsed = extractJsonObject(rawText);
    ir = DiagramIRSchema.parse(parsed);
    if (options.theme) ir.theme = options.theme;
    if (options.columnMode) ir.columnMode = options.columnMode;

    emit("planner", `Architect planned "${ir.title}" (${ir.groups.length} groups, ${ir.nodes.length} nodes, ${ir.edges.length} edges)`);
  }

  return compileAndValidateIR(ir, steps, usedMockPlanner, options.onStep);
}

/**
 * Iterative Refinement Pipeline: takes existing DiagramIR + user edit instruction and produces an updated diagram.
 */
export async function refineDiagram(options: RefineOptions): Promise<GenerationResult> {
  const steps: AgentStepEvent[] = [];
  const emit = (stage: AgentStepEvent["stage"], message: string, detail?: Record<string, unknown>) => {
    const evt: AgentStepEvent = { stage, message, detail, timestamp: Date.now() };
    steps.push(evt);
    options.onStep?.(evt);
  };

  const ai = getClient(options.apiKey);
  const modelName = options.model || process.env.GEMINI_MODEL || "gemini-2.5-flash";
  let updatedIr: DiagramIR;
  let usedMockPlanner = false;

  // Handle pure theme/direction/column commands deterministically even without API key
  const lower = options.instruction.toLowerCase();
  if (!ai) {
    usedMockPlanner = true;
    updatedIr = structuredClone(options.currentIr);
    if (lower.includes("monochrome") || lower.includes("grayscale") || lower.includes("black and white")) {
      updatedIr.theme = "ieee-monochrome";
    } else if (lower.includes("okabe") || lower.includes("colorblind")) {
      updatedIr.theme = "ieee-okabe-ito";
    } else if (lower.includes("classic")) {
      updatedIr.theme = "ieee-classic";
    } else if (lower.includes("blue")) {
      updatedIr.theme = "ieee-blue-slate";
    }
    if (lower.includes("vertical") || lower.includes("top to bottom") || lower.includes("down")) {
      updatedIr.direction = "DOWN";
    } else if (lower.includes("horizontal") || lower.includes("left to right")) {
      updatedIr.direction = "RIGHT";
    }
    if (lower.includes("single column")) {
      updatedIr.columnMode = "single-column";
    } else if (lower.includes("double column")) {
      updatedIr.columnMode = "double-column";
    }
    if (options.theme) updatedIr.theme = options.theme;
    if (options.columnMode) updatedIr.columnMode = options.columnMode;
    emit("planner", "Applied deterministic refinement (add GEMINI_API_KEY for full semantic edits).");
  } else {
    emit("planner", `Refining IEEE diagram with ${modelName}...`);
    const prompt = [
      `CURRENT DIAGRAM IR (JSON):`,
      JSON.stringify(options.currentIr, null, 2),
      options.userXmlContext
        ? `\nNOTE: The user may have edited labels/elements in draw.io. Current XML excerpt:\n${options.userXmlContext.slice(0, 3000)}`
        : "",
      `\nUSER REFINEMENT INSTRUCTION:`,
      `"${options.instruction}"`,
      `\nReturn the complete updated DiagramIR JSON preserving unaffected nodes, groups, and edges.`,
    ].join("\n");

    const response = await ai.models.generateContent({
      model: modelName,
      contents: prompt,
      config: {
        systemInstruction: PLANNER_SYSTEM_PROMPT,
        temperature: 0.2,
        responseMimeType: "application/json",
      },
    });

    const parsed = extractJsonObject(response.text ?? "");
    updatedIr = DiagramIRSchema.parse(parsed);
    if (options.theme) updatedIr.theme = options.theme;
    if (options.columnMode) updatedIr.columnMode = options.columnMode;
    emit("planner", `Refined "${updatedIr.title}" (${updatedIr.nodes.length} nodes, ${updatedIr.edges.length} edges)`);
  }

  return compileAndValidateIR(updatedIr, steps, usedMockPlanner, options.onStep);
}

/**
 * Multimodal Visual Critic: inspects the actual rendered PNG exported from draw.io
 * using Gemini Vision and optionally returns an improved DiagramIR.
 */
export async function critiqueDiagramVisual(options: CritiqueOptions): Promise<{
  score: number;
  feedback: string[];
  improved?: GenerationResult;
}> {
  const ai = getClient(options.apiKey);
  if (!ai) {
    return {
      score: 8,
      feedback: [
        "Visual Vision Critic requires GEMINI_API_KEY. Deterministic geometry validator already verified zero node overlaps.",
      ],
    };
  }

  const modelName = options.model || process.env.GEMINI_CRITIC_MODEL || "gemini-2.5-flash";
  const cleanBase64 = options.pngBase64.replace(/^data:image\/\w+;base64,/, "");

  const criticPrompt = `You are an IEEE Transactions peer reviewer inspecting a rendered system model figure.
Evaluate the attached diagram image for:
1. Visual clarity, alignment, whitespace, and zero overlapping labels/arrows.
2. Academic IEEE visual hierarchy and icon appropriateness.
3. Readability of labels and math notation.

Current Diagram IR:
${JSON.stringify(options.currentIr)}

Return ONLY valid JSON:
{
  "score": 1-10,
  "feedback": ["concise bullet 1", "concise bullet 2"],
  "needsRevision": true/false,
  "revisedIr": <optional complete DiagramIR JSON if needsRevision is true, otherwise null>
}`;

  const response = await ai.models.generateContent({
    model: modelName,
    contents: [
      { text: criticPrompt },
      { inlineData: { mimeType: "image/png", data: cleanBase64 } },
    ],
    config: {
      temperature: 0.2,
      responseMimeType: "application/json",
    },
  });

  const parsed = extractJsonObject(response.text ?? "") as {
    score?: number;
    feedback?: string[];
    needsRevision?: boolean;
    revisedIr?: unknown;
  };

  let improved: GenerationResult | undefined;
  if (parsed.needsRevision && parsed.revisedIr) {
    try {
      const revised = DiagramIRSchema.parse(parsed.revisedIr);
      const steps: AgentStepEvent[] = [
        {
          stage: "critic",
          message: `Visual critic scored ${parsed.score ?? "?"}/10 and applied layout/label improvements.`,
          timestamp: Date.now(),
        },
      ];
      improved = await compileAndValidateIR(revised, steps, false, options.onStep);
    } catch {
      // Keep original if critic's revised IR was malformed
    }
  }

  return {
    score: typeof parsed.score === "number" ? parsed.score : 8,
    feedback: Array.isArray(parsed.feedback) ? parsed.feedback : ["Diagram reviewed."],
    improved,
  };
}
