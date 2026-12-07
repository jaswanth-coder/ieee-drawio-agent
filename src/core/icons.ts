/**
 * Verified draw.io Icon & Stencil Registry
 *
 * Every style string here uses official built-in draw.io / mxGraph stencils
 * that render natively on https://app.diagrams.net and https://embed.diagrams.net
 * without external dependencies.
 */

export interface DrawioIconSpec {
  id: string;
  name: string;
  category: "communications" | "computing" | "ai-ml" | "electrical" | "flowchart" | "security";
  tags: string[];
  /** Base mxGraph style string (theme colors are injected by the IEEE compiler) */
  baseStyle: string;
  /** Default width & height in px for clean IEEE proportions */
  defaultWidth: number;
  defaultHeight: number;
  /** Whether the label should be placed below the icon instead of inside */
  labelBelow: boolean;
  /** Whether this icon uses fillColor as its primary silhouette color */
  fillDriven: boolean;
}

export const ICON_CATALOG: DrawioIconSpec[] = [
  // ── Communications / Wireless / Networking ──────────────────────────────
  {
    id: "base_station",
    name: "Base Station / gNB / Radio Tower",
    category: "communications",
    tags: ["bs", "gnb", "base station", "tower", "antenna", "5g", "6g", "cellular", "transmitter", "macrocell"],
    baseStyle: "shape=mxgraph.networks.radio_tower;sketch=0;html=1;pointerEvents=1;dashed=0;outlineConnect=0;aspect=fixed;",
    defaultWidth: 48,
    defaultHeight: 68,
    labelBelow: true,
    fillDriven: true,
  },
  {
    id: "antenna",
    name: "RF Antenna / Transceiver",
    category: "communications",
    tags: ["antenna", "rf", "mimo", "transceiver", "tx", "rx", "wireless", "signal"],
    baseStyle: "shape=mxgraph.electrical.radio.aerial_-_antenna_1;html=1;pointerEvents=1;aspect=fixed;",
    defaultWidth: 44,
    defaultHeight: 56,
    labelBelow: true,
    fillDriven: false,
  },
  {
    id: "satellite",
    name: "LEO / GEO Satellite",
    category: "communications",
    tags: ["satellite", "leo", "ntn", "space", "orbit", "relay"],
    baseStyle: "shape=mxgraph.networks.satellite;sketch=0;html=1;pointerEvents=1;dashed=0;outlineConnect=0;aspect=fixed;",
    defaultWidth: 62,
    defaultHeight: 54,
    labelBelow: true,
    fillDriven: true,
  },
  {
    id: "satellite_dish",
    name: "Ground Station / Satellite Dish",
    category: "communications",
    tags: ["dish", "ground station", "gateway", "earth station", "receiver"],
    baseStyle: "shape=mxgraph.networks.satellite_dish;sketch=0;html=1;pointerEvents=1;dashed=0;outlineConnect=0;aspect=fixed;",
    defaultWidth: 54,
    defaultHeight: 58,
    labelBelow: true,
    fillDriven: true,
  },
  {
    id: "mobile_ue",
    name: "Mobile User Equipment (UE)",
    category: "communications",
    tags: ["ue", "mobile", "phone", "smartphone", "user", "handset", "client", "device", "terminal"],
    baseStyle: "shape=mxgraph.networks.mobile;sketch=0;html=1;pointerEvents=1;dashed=0;outlineConnect=0;aspect=fixed;",
    defaultWidth: 36,
    defaultHeight: 60,
    labelBelow: true,
    fillDriven: true,
  },
  {
    id: "access_point",
    name: "Wireless Access Point / Small Cell",
    category: "communications",
    tags: ["ap", "wifi", "wlan", "small cell", "hub", "iot gateway", "wireless hub"],
    baseStyle: "shape=mxgraph.networks.wireless_hub;sketch=0;html=1;pointerEvents=1;dashed=0;outlineConnect=0;aspect=fixed;",
    defaultWidth: 56,
    defaultHeight: 46,
    labelBelow: true,
    fillDriven: true,
  },
  {
    id: "router",
    name: "Network Router / Gateway",
    category: "communications",
    tags: ["router", "gateway", "backhaul", "core", "forwarding", "packet"],
    baseStyle: "shape=mxgraph.cisco.routers.router;sketch=0;html=1;pointerEvents=1;dashed=0;outlineConnect=0;aspect=fixed;strokeColor=#FFFFFF;",
    defaultWidth: 60,
    defaultHeight: 44,
    labelBelow: true,
    fillDriven: true,
  },
  {
    id: "switch",
    name: "Network Switch / SDN Switch",
    category: "communications",
    tags: ["switch", "sdn", "ethernet", "fabric", "aggregation"],
    baseStyle: "shape=mxgraph.cisco.switches.workgroup_switch;sketch=0;html=1;pointerEvents=1;dashed=0;outlineConnect=0;aspect=fixed;strokeColor=#FFFFFF;",
    defaultWidth: 60,
    defaultHeight: 38,
    labelBelow: true,
    fillDriven: true,
  },
  {
    id: "vehicle",
    name: "Connected Vehicle / V2X",
    category: "communications",
    tags: ["vehicle", "car", "v2x", "v2v", "autonomous", "vanet", "bus", "mobility"],
    baseStyle: "shape=mxgraph.networks.bus;sketch=0;html=1;pointerEvents=1;dashed=0;outlineConnect=0;aspect=fixed;",
    defaultWidth: 66,
    defaultHeight: 40,
    labelBelow: true,
    fillDriven: true,
  },
  {
    id: "iot_sensor",
    name: "IoT Sensor / Camera Node",
    category: "communications",
    tags: ["sensor", "iot", "camera", "edge device", "telemetry", "actuator", "monitor"],
    baseStyle: "shape=mxgraph.networks.security_camera;sketch=0;html=1;pointerEvents=1;dashed=0;outlineConnect=0;aspect=fixed;",
    defaultWidth: 54,
    defaultHeight: 42,
    labelBelow: true,
    fillDriven: true,
  },
  {
    id: "cloud_network",
    name: "Cloud / Wireless Channel / Core Network",
    category: "communications",
    tags: ["cloud", "channel", "internet", "wan", "core network", "wireless channel", "environment"],
    baseStyle: "ellipse;shape=cloud;whiteSpace=wrap;html=1;",
    defaultWidth: 128,
    defaultHeight: 74,
    labelBelow: false,
    fillDriven: false,
  },

  // ── Computing / Edge / Cloud ────────────────────────────────────────────
  {
    id: "server",
    name: "Edge / Cloud Server (MEC)",
    category: "computing",
    tags: ["server", "mec", "edge server", "compute", "aggregator", "parameter server", "cloud server", "gpu"],
    baseStyle: "shape=mxgraph.networks.server;sketch=0;html=1;pointerEvents=1;dashed=0;outlineConnect=0;aspect=fixed;",
    defaultWidth: 46,
    defaultHeight: 64,
    labelBelow: true,
    fillDriven: true,
  },
  {
    id: "server_storage",
    name: "Storage Server / Data Center",
    category: "computing",
    tags: ["storage", "datacenter", "cluster", "rack", "repository", "archive"],
    baseStyle: "shape=mxgraph.networks.server_storage;sketch=0;html=1;pointerEvents=1;dashed=0;outlineConnect=0;aspect=fixed;",
    defaultWidth: 54,
    defaultHeight: 62,
    labelBelow: true,
    fillDriven: true,
  },
  {
    id: "database",
    name: "Database / Replay Buffer / Dataset",
    category: "computing",
    tags: ["database", "db", "dataset", "buffer", "memory", "cache", "knowledge base", "vector db", "experience replay"],
    baseStyle: "shape=mxgraph.cisco.storage.relational_database;sketch=0;html=1;pointerEvents=1;dashed=0;outlineConnect=0;aspect=fixed;strokeColor=#FFFFFF;",
    defaultWidth: 108,
    defaultHeight: 66,
    labelBelow: false,
    fillDriven: false,
  },
  {
    id: "laptop",
    name: "Client Laptop / Edge Terminal",
    category: "computing",
    tags: ["laptop", "client", "workstation", "local client", "fl client", "participant"],
    baseStyle: "shape=mxgraph.networks.laptop;sketch=0;html=1;pointerEvents=1;dashed=0;outlineConnect=0;aspect=fixed;",
    defaultWidth: 62,
    defaultHeight: 42,
    labelBelow: true,
    fillDriven: true,
  },
  {
    id: "users",
    name: "Multi-User Group / Agents",
    category: "computing",
    tags: ["users", "agents", "clients", "participants", "crowd", "stakeholders"],
    baseStyle: "shape=mxgraph.networks.users;sketch=0;html=1;pointerEvents=1;dashed=0;outlineConnect=0;aspect=fixed;",
    defaultWidth: 58,
    defaultHeight: 54,
    labelBelow: true,
    fillDriven: true,
  },

  // ── Security / Privacy ──────────────────────────────────────────────────
  {
    id: "firewall",
    name: "Firewall / Access Gate",
    category: "security",
    tags: ["firewall", "security", "ids", "filter", "defense", "guardrail"],
    baseStyle: "shape=mxgraph.cisco.firewalls.firewall;sketch=0;html=1;pointerEvents=1;dashed=0;outlineConnect=0;aspect=fixed;strokeColor=#FFFFFF;",
    defaultWidth: 46,
    defaultHeight: 58,
    labelBelow: true,
    fillDriven: true,
  },
  {
    id: "lock",
    name: "Encryption / Privacy / Auth",
    category: "security",
    tags: ["lock", "crypto", "encryption", "privacy", "differential privacy", "auth", "key", "blockchain"],
    baseStyle: "shape=mxgraph.networks.lock;sketch=0;html=1;pointerEvents=1;dashed=0;outlineConnect=0;aspect=fixed;",
    defaultWidth: 42,
    defaultHeight: 54,
    labelBelow: true,
    fillDriven: true,
  },

  // ── AI / ML / Deep Learning ─────────────────────────────────────────────
  {
    id: "layer_stack",
    name: "Stacked Layers / Transformer / RIS Array",
    category: "ai-ml",
    tags: ["layers", "transformer", "cnn", "neural network", "dnn", "ris", "metasurface", "array", "stack", "blocks", "mlp"],
    baseStyle: "shape=mxgraph.basic.layered_rect;dx=8;outlineConnect=0;whiteSpace=wrap;html=1;",
    defaultWidth: 136,
    defaultHeight: 62,
    labelBelow: false,
    fillDriven: false,
  },
  {
    id: "tensor_cube",
    name: "3D Tensor / Feature Map / Embedding",
    category: "ai-ml",
    tags: ["tensor", "feature map", "embedding", "latent", "cube", "matrix", "volume", "representation"],
    baseStyle: "shape=cube;whiteSpace=wrap;html=1;boundedLbl=1;backgroundOutline=1;darkOpacity=0.06;darkOpacity2=0.12;size=12;",
    defaultWidth: 120,
    defaultHeight: 64,
    labelBelow: false,
    fillDriven: false,
  },
  {
    id: "encoder",
    name: "Encoder / Downsampler",
    category: "ai-ml",
    tags: ["encoder", "compressor", "projection", "downsample", "feature extractor"],
    baseStyle: "shape=trapezoid;perimeter=trapezoidPerimeter;whiteSpace=wrap;html=1;fixedSize=1;size=14;",
    defaultWidth: 126,
    defaultHeight: 54,
    labelBelow: false,
    fillDriven: false,
  },
  {
    id: "decoder",
    name: "Decoder / Upsampler / Generator",
    category: "ai-ml",
    tags: ["decoder", "generator", "reconstructor", "upsample", "head"],
    baseStyle: "shape=trapezoid;perimeter=trapezoidPerimeter;whiteSpace=wrap;html=1;fixedSize=1;size=14;flipV=1;",
    defaultWidth: 126,
    defaultHeight: 54,
    labelBelow: false,
    fillDriven: false,
  },
  {
    id: "model_hex",
    name: "Core Model / Policy / Optimizer",
    category: "ai-ml",
    tags: ["model", "llm", "agent", "policy", "critic", "actor", "optimizer", "solver", "scheduler", "estimator"],
    baseStyle: "shape=hexagon;perimeter=hexagonPerimeter2;whiteSpace=wrap;html=1;fixedSize=1;size=14;",
    defaultWidth: 136,
    defaultHeight: 56,
    labelBelow: false,
    fillDriven: false,
  },

  // ── Signal Processing / Control / Electrical ────────────────────────────
  {
    id: "summing_junction",
    name: "Summing Junction (+)",
    category: "electrical",
    tags: ["sum", "adder", "plus", "junction", "combine", "noise", "awgn", "residual"],
    baseStyle: "shape=mxgraph.flowchart.or;whiteSpace=wrap;html=1;aspect=fixed;",
    defaultWidth: 38,
    defaultHeight: 38,
    labelBelow: true,
    fillDriven: false,
  },
  {
    id: "multiplier",
    name: "Multiplier / Mixer (×)",
    category: "electrical",
    tags: ["multiply", "mixer", "modulator", "product", "hadamard", "scale"],
    baseStyle: "shape=mxgraph.flowchart.summing_function;whiteSpace=wrap;html=1;aspect=fixed;",
    defaultWidth: 38,
    defaultHeight: 38,
    labelBelow: true,
    fillDriven: false,
  },
  {
    id: "amplifier",
    name: "Amplifier / Gain / Buffer",
    category: "electrical",
    tags: ["amplifier", "gain", "pa", "lna", "buffer", "power"],
    baseStyle: "triangle;whiteSpace=wrap;html=1;",
    defaultWidth: 56,
    defaultHeight: 52,
    labelBelow: false,
    fillDriven: false,
  },
  {
    id: "delay",
    name: "Delay Element (z⁻¹)",
    category: "electrical",
    tags: ["delay", "unit delay", "shift", "timing", "latency"],
    baseStyle: "shape=mxgraph.flowchart.delay;whiteSpace=wrap;html=1;",
    defaultWidth: 88,
    defaultHeight: 46,
    labelBelow: false,
    fillDriven: false,
  },
  {
    id: "filter",
    name: "Signal Filter / Equalizer",
    category: "electrical",
    tags: ["filter", "bandpass", "lowpass", "equalizer", "matched filter", "dsp"],
    baseStyle: "shape=mxgraph.electrical.abstract.filter;html=1;pointerEvents=1;aspect=fixed;",
    defaultWidth: 56,
    defaultHeight: 48,
    labelBelow: true,
    fillDriven: false,
  },
  {
    id: "adc",
    name: "ADC / Quantizer",
    category: "electrical",
    tags: ["adc", "quantizer", "sampler", "digitizer"],
    baseStyle: "shape=mxgraph.electrical.abstract.adc;html=1;pointerEvents=1;aspect=fixed;",
    defaultWidth: 64,
    defaultHeight: 42,
    labelBelow: true,
    fillDriven: false,
  },

  // ── Flowchart / General Blocks ──────────────────────────────────────────
  {
    id: "process_block",
    name: "IEEE Processing Block",
    category: "flowchart",
    tags: ["block", "process", "module", "algorithm", "function", "stage", "transform", "compute"],
    baseStyle: "rounded=1;arcSize=10;whiteSpace=wrap;html=1;",
    defaultWidth: 132,
    defaultHeight: 54,
    labelBelow: false,
    fillDriven: false,
  },
  {
    id: "sharp_block",
    name: "Sharp Rectangular System Block",
    category: "flowchart",
    tags: ["box", "rect", "system", "plant", "controller", "transfer function"],
    baseStyle: "rounded=0;whiteSpace=wrap;html=1;",
    defaultWidth: 132,
    defaultHeight: 52,
    labelBelow: false,
    fillDriven: false,
  },
  {
    id: "decision",
    name: "Decision / Gate / Threshold",
    category: "flowchart",
    tags: ["decision", "gate", "threshold", "switch", "branch", "condition", "check", "verify"],
    baseStyle: "rhombus;whiteSpace=wrap;html=1;",
    defaultWidth: 108,
    defaultHeight: 68,
    labelBelow: false,
    fillDriven: false,
  },
  {
    id: "data_io",
    name: "Data / Signal Input-Output",
    category: "flowchart",
    tags: ["input", "output", "data", "signal", "stream", "prompt", "query", "observation"],
    baseStyle: "shape=parallelogram;perimeter=parallelogramPerimeter;whiteSpace=wrap;html=1;fixedSize=1;size=14;",
    defaultWidth: 132,
    defaultHeight: 48,
    labelBelow: false,
    fillDriven: false,
  },
  {
    id: "document",
    name: "Document / Report / Log",
    category: "flowchart",
    tags: ["document", "paper", "report", "log", "metrics", "spec"],
    baseStyle: "shape=document;whiteSpace=wrap;html=1;boundedLbl=1;",
    defaultWidth: 112,
    defaultHeight: 62,
    labelBelow: false,
    fillDriven: false,
  },
];

export const ICON_BY_ID = new Map<string, DrawioIconSpec>(
  ICON_CATALOG.map((icon) => [icon.id, icon])
);

export function getIconById(id?: string): DrawioIconSpec | undefined {
  if (!id) return undefined;
  return ICON_BY_ID.get(id.trim().toLowerCase());
}

/**
 * Semantic search over the verified draw.io icon catalog.
 * Used both as a Gemini tool and as a deterministic fallback resolver.
 */
export function searchIcons(query: string, limit = 5): DrawioIconSpec[] {
  const q = query.toLowerCase().trim();
  if (!q) return ICON_CATALOG.slice(0, limit);
  const tokens = q.split(/[\s,/_-]+/).filter(Boolean);

  const scored = ICON_CATALOG.map((icon) => {
    let score = 0;
    if (icon.id === q) score += 100;
    if (icon.name.toLowerCase().includes(q)) score += 40;
    for (const tag of icon.tags) {
      if (tag === q) score += 50;
      else if (tag.includes(q) || q.includes(tag)) score += 20;
    }
    for (const tok of tokens) {
      if (icon.id.includes(tok)) score += 15;
      if (icon.name.toLowerCase().includes(tok)) score += 10;
      if (icon.category.includes(tok)) score += 6;
      for (const tag of icon.tags) {
        if (tag === tok) score += 18;
        else if (tag.includes(tok)) score += 8;
      }
    }
    return { icon, score };
  });

  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.icon);
}

/**
 * Resolves the best verified icon for a DiagramNode, guaranteeing a valid stencil.
 */
export function resolveIconForNode(node: {
  label: string;
  sublabel?: string;
  role: string;
  iconId?: string;
}): DrawioIconSpec {
  // 1. Direct verified iconId match
  const direct = getIconById(node.iconId);
  if (direct) return direct;

  // 2. Role-specific deterministic defaults
  const roleDefaults: Record<string, string> = {
    process: "process_block",
    module: "sharp_block",
    model: "model_hex",
    data: "data_io",
    storage: "database",
    decision: "decision",
    junction: "summing_junction",
    cloud: "cloud_network",
    layer_stack: "layer_stack",
  };

  // If role is "icon" or an unrecognized iconId was suggested, search semantically
  if (node.role === "icon" || node.iconId) {
    const query = [node.iconId, node.label, node.sublabel].filter(Boolean).join(" ");
    const matches = searchIcons(query, 1);
    if (matches.length > 0) return matches[0];
  }

  // Fallback to role default
  const fallbackId = roleDefaults[node.role] ?? "process_block";
  return ICON_BY_ID.get(fallbackId) ?? ICON_CATALOG[0];
}

/**
 * Compact catalog summary string for injecting into LLM system prompts.
 */
export function getCatalogPromptSummary(): string {
  return ICON_CATALOG.map(
    (i) => `- ${i.id} (${i.category}): ${i.name} [tags: ${i.tags.slice(0, 5).join(", ")}]`
  ).join("\n");
}
