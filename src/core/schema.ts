import { z } from "zod";

export const IEEEThemeIdSchema = z.enum([
  "ieee-classic",       // Crisp grayscale & muted navy (classic IEEE Transactions)
  "ieee-blue-slate",    // Publication-safe slate blue & warm amber accents
  "ieee-okabe-ito",     // Colorblind-safe Okabe-Ito academic palette
  "ieee-monochrome",    // Pure black/white/gray for strict B&W print
]);

export type IEEEThemeId = z.infer<typeof IEEEThemeIdSchema>;

export const IEEEColumnModeSchema = z.enum([
  "double-column",      // ~7.16 in (~720-960px canvas width)
  "single-column",      // ~3.5 in (~420-520px canvas width)
  "auto",
]);

export type IEEEColumnMode = z.infer<typeof IEEEColumnModeSchema>;

export const LayoutDirectionSchema = z.enum([
  "RIGHT",              // Left-to-Right (most common for IEEE system models)
  "DOWN",               // Top-to-Bottom (hierarchical / layered architectures)
]);

export type LayoutDirection = z.infer<typeof LayoutDirectionSchema>;

export const NodeRoleSchema = z.enum([
  "process",            // Standard processing block (Encoder, Estimator, Optimizer)
  "module",             // Highlighted core module / proposed algorithm
  "model",              // ML/AI model, neural network, LLM, Transformer
  "data",               // Input/output data, tensor, signal, dataset
  "storage",            // Database, replay buffer, memory, cache
  "icon",               // Hardware / network / physical entity icon (BS, UE, UAV, Server, Antenna)
  "decision",           // Gate, switch, comparator, threshold
  "junction",           // Summing point (+), multiplier (x), splitter
  "cloud",              // Wireless channel, cloud network, internet
  "layer_stack",        // Stacked layers (Transformer blocks, CNN layers, RIS array)
]);

export type NodeRole = z.infer<typeof NodeRoleSchema>;

export const EdgeKindSchema = z.enum([
  "data",               // Solid line, classic arrowhead (primary signal/data flow)
  "control",            // Dashed line, open/classic arrowhead (control, feedback, gradients)
  "wireless",           // Dashed/dotted or styled RF/wireless link
  "bidirectional",      // Solid line with arrows on both ends
]);

export type EdgeKind = z.infer<typeof EdgeKindSchema>;

export const DiagramNodeSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  sublabel: z.string().optional(),
  role: NodeRoleSchema.default("process"),
  iconId: z.string().optional(),
  groupId: z.string().optional(),
  accent: z.enum(["primary", "secondary", "neutral", "highlight", "muted"]).default("neutral"),
  width: z.number().positive().optional(),
  height: z.number().positive().optional(),
});

export type DiagramNode = z.infer<typeof DiagramNodeSchema>;

export const DiagramGroupSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  parentId: z.string().optional(),
  accent: z.enum(["primary", "secondary", "neutral", "highlight", "muted"]).default("neutral"),
  dashed: z.boolean().default(true),
});

export type DiagramGroup = z.infer<typeof DiagramGroupSchema>;

export const DiagramEdgeSchema = z.object({
  id: z.string().min(1),
  source: z.string().min(1),
  target: z.string().min(1),
  label: z.string().optional(),
  kind: EdgeKindSchema.default("data"),
});

export type DiagramEdge = z.infer<typeof DiagramEdgeSchema>;

export const DiagramIRSchema = z.object({
  title: z.string().min(1),
  caption: z.string().optional(),
  domain: z.string().default("general"),
  direction: LayoutDirectionSchema.default("RIGHT"),
  columnMode: IEEEColumnModeSchema.default("double-column"),
  theme: IEEEThemeIdSchema.default("ieee-blue-slate"),
  useMathJax: z.boolean().default(true),
  groups: z.array(DiagramGroupSchema).default([]),
  nodes: z.array(DiagramNodeSchema).min(1),
  edges: z.array(DiagramEdgeSchema).default([]),
});

export type DiagramIR = z.infer<typeof DiagramIRSchema>;

export interface LayoutPoint {
  x: number;
  y: number;
}

export interface PositionedBox {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  parentId?: string;
}

export interface PositionedEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
  kind: EdgeKind;
  waypoints: LayoutPoint[];
  exitX?: number;
  exitY?: number;
  entryX?: number;
  entryY?: number;
}

export interface LayoutResult {
  width: number;
  height: number;
  groups: Map<string, PositionedBox>;
  nodes: Map<string, PositionedBox>;
  edges: PositionedEdge[];
}

export interface ValidationIssue {
  severity: "error" | "warning";
  code: string;
  message: string;
  cellIds?: string[];
}

export interface AgentStepEvent {
  stage: "planner" | "icons" | "layout" | "compiler" | "validator" | "critic" | "done" | "error";
  message: string;
  detail?: Record<string, unknown>;
  timestamp: number;
}

export interface GenerationResult {
  ir: DiagramIR;
  xml: string;
  layout: {
    width: number;
    height: number;
    nodeCount: number;
    edgeCount: number;
    groupCount: number;
  };
  validation: {
    passed: boolean;
    issues: ValidationIssue[];
  };
  steps: AgentStepEvent[];
  usedMockPlanner: boolean;
}
