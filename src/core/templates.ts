import type { DiagramIR, IEEEColumnMode, IEEEThemeId } from "./schema.js";

/**
 * Curated IEEE benchmark system models used for:
 * 1. Automated testing & visual verification benchmarks
 * 2. Instant interactive preview when no GEMINI_API_KEY is configured yet
 */
export function buildDemoTemplateForPrompt(
  prompt: string,
  options: { theme?: IEEEThemeId; columnMode?: IEEEColumnMode } = {}
): DiagramIR {
  const lower = prompt.toLowerCase();
  const theme = options.theme ?? "ieee-blue-slate";
  const columnMode = options.columnMode ?? "double-column";

  if (lower.includes("federated") || lower.includes("fl ") || lower.includes("privacy")) {
    return {
      title: "Privacy-Preserving Federated Learning System Model",
      domain: "ai-ml",
      direction: "RIGHT",
      columnMode,
      theme,
      useMathJax: true,
      groups: [
        { id: "g_clients", label: "Distributed Edge Clients (k = 1, ..., K)", accent: "primary", dashed: true },
        { id: "g_privacy", label: "Privacy & Channel Layer", accent: "muted", dashed: true },
        { id: "g_server", label: "Central Aggregation Server", accent: "secondary", dashed: true },
      ],
      nodes: [
        { id: "c1", label: "Edge Client 1", sublabel: "$$\\mathcal{D}_1$$", role: "icon", iconId: "mobile_ue", groupId: "g_clients", accent: "primary" },
        { id: "c2", label: "Edge Client 2", sublabel: "$$\\mathcal{D}_2$$", role: "icon", iconId: "laptop", groupId: "g_clients", accent: "primary" },
        { id: "c3", label: "IoT Node K", sublabel: "$$\\mathcal{D}_K$$", role: "icon", iconId: "iot_sensor", groupId: "g_clients", accent: "primary" },
        { id: "local_opt", label: "Local SGD Update", sublabel: "$$w_k^{(t+1)} = w^{(t)} - \\eta \\nabla F_k$$", role: "process", iconId: "process_block", groupId: "g_clients", accent: "neutral" },
        { id: "dp", label: "DP Noise & Encryption", sublabel: "$$\\mathcal{N}(0, \\sigma^2 I)$$", role: "icon", iconId: "lock", groupId: "g_privacy", accent: "highlight" },
        { id: "agg", label: "Secure FedAvg Aggregator", sublabel: "$$w^{(t+1)} = \\sum_k p_k \\tilde{w}_k^{(t+1)}$$", role: "module", iconId: "model_hex", groupId: "g_server", accent: "secondary" },
        { id: "global_db", label: "Global Model Store", sublabel: "$$w^{(t+1)}$$", role: "storage", iconId: "database", groupId: "g_server", accent: "neutral" },
      ],
      edges: [
        { id: "e1", source: "c1", target: "local_opt", kind: "data" },
        { id: "e2", source: "c2", target: "local_opt", kind: "data" },
        { id: "e3", source: "c3", target: "local_opt", kind: "data" },
        { id: "e4", source: "local_opt", target: "dp", label: "$$\\Delta w_k^{(t)}$$", kind: "data" },
        { id: "e5", source: "dp", target: "agg", label: "Encrypted Gradients", kind: "wireless" },
        { id: "e6", source: "agg", target: "global_db", label: "Checkpoint", kind: "data" },
        { id: "e7", source: "agg", target: "local_opt", label: "Broadcast $$w^{(t+1)}$$", kind: "control" },
      ],
    };
  }

  if (lower.includes("transformer") || lower.includes("llm") || lower.includes("rag") || lower.includes("neural") || lower.includes("deep learning")) {
    return {
      title: "Retrieval-Augmented Multimodal Transformer Architecture",
      domain: "ai-ml",
      direction: "RIGHT",
      columnMode,
      theme,
      useMathJax: true,
      groups: [
        { id: "g_input", label: "Input Encoding Stage", accent: "neutral", dashed: true },
        { id: "g_rag", label: "Knowledge Retrieval Module", accent: "secondary", dashed: true },
        { id: "g_core", label: "Proposed Cross-Modal Backbone", accent: "primary", dashed: true },
        { id: "g_out", label: "Inference & Loss", accent: "highlight", dashed: true },
      ],
      nodes: [
        { id: "in_x", label: "Input Query", sublabel: "$$\\mathbf{x} \\in \\mathbb{R}^{L \\times d}$$", role: "data", iconId: "data_io", groupId: "g_input", accent: "neutral" },
        { id: "enc", label: "Token & Patch Encoder", sublabel: "$$E_\\theta(\\mathbf{x})$$", role: "process", iconId: "encoder", groupId: "g_input", accent: "primary" },
        { id: "vdb", label: "Vector Knowledge Base", sublabel: "Top-K Index", role: "storage", iconId: "database", groupId: "g_rag", accent: "secondary" },
        { id: "ret", label: "Dense Retriever", sublabel: "$$\\text{sim}(\\mathbf{q}, \\mathbf{k}_i)$$", role: "process", iconId: "process_block", groupId: "g_rag", accent: "secondary" },
        { id: "xfmr", label: "N × Transformer Layers", sublabel: "Multi-Head Cross-Attention", role: "layer_stack", iconId: "layer_stack", groupId: "g_core", accent: "primary" },
        { id: "fuse", label: "Residual Norm", sublabel: "$$\\oplus$$", role: "junction", iconId: "summing_junction", groupId: "g_core", accent: "neutral" },
        { id: "dec", label: "Task Decoder Head", sublabel: "$$\\hat{\\mathbf{y}}$$", role: "module", iconId: "decoder", groupId: "g_out", accent: "highlight" },
        { id: "loss", label: "Composite Loss", sublabel: "$$\\mathcal{L}_{\\text{CE}} + \\lambda \\mathcal{L}_{\\text{KL}}$$", role: "process", iconId: "sharp_block", groupId: "g_out", accent: "highlight" },
      ],
      edges: [
        { id: "e1", source: "in_x", target: "enc", kind: "data" },
        { id: "e2", source: "enc", target: "ret", label: "$$\\mathbf{q}$$", kind: "data" },
        { id: "e3", source: "vdb", target: "ret", label: "Context $$\\mathcal{C}_K$$", kind: "bidirectional" },
        { id: "e4", source: "enc", target: "xfmr", label: "$$\\mathbf{H}_0$$", kind: "data" },
        { id: "e5", source: "ret", target: "xfmr", label: "Retrieved Keys", kind: "data" },
        { id: "e6", source: "xfmr", target: "fuse", kind: "data" },
        { id: "e7", source: "fuse", target: "dec", label: "$$\\mathbf{Z}$$", kind: "data" },
        { id: "e8", source: "dec", target: "loss", label: "$$\\hat{\\mathbf{y}}$$", kind: "data" },
        { id: "e9", source: "loss", target: "xfmr", label: "Backprop $$\\nabla_\\theta \\mathcal{L}$$", kind: "control" },
      ],
    };
  }

  if (lower.includes("control") || lower.includes("pid") || lower.includes("mpc") || lower.includes("robot")) {
    return {
      title: "Closed-Loop Model Predictive Control (MPC) System",
      domain: "control",
      direction: "RIGHT",
      columnMode,
      theme,
      useMathJax: true,
      groups: [
        { id: "g_ctrl", label: "Predictive Controller", accent: "primary", dashed: true },
        { id: "g_plant", label: "Physical Plant & Sensing", accent: "secondary", dashed: true },
      ],
      nodes: [
        { id: "ref", label: "Reference Trajectory", sublabel: "$$r(k)$$", role: "data", iconId: "data_io", accent: "neutral" },
        { id: "sum", label: "Error", sublabel: "$$e(k)$$", role: "junction", iconId: "summing_junction", groupId: "g_ctrl", accent: "neutral" },
        { id: "mpc", label: "MPC Optimizer", sublabel: "$$\\min_u J(x, u)$$", role: "module", iconId: "model_hex", groupId: "g_ctrl", accent: "primary" },
        { id: "plant", label: "Nonlinear Plant", sublabel: "$$\\dot{x} = f(x, u)$$", role: "process", iconId: "sharp_block", groupId: "g_plant", accent: "secondary" },
        { id: "sensor", label: "State Observer / EKF", sublabel: "$$\\hat{x}(k)$$", role: "process", iconId: "filter", groupId: "g_plant", accent: "muted" },
        { id: "out_y", label: "System Output", sublabel: "$$y(k)$$", role: "data", iconId: "data_io", accent: "highlight" },
      ],
      edges: [
        { id: "e1", source: "ref", target: "sum", label: "$$+$$", kind: "data" },
        { id: "e2", source: "sum", target: "mpc", label: "$$e(k)$$", kind: "data" },
        { id: "e3", source: "mpc", target: "plant", label: "$$u^*(k)$$", kind: "data" },
        { id: "e4", source: "plant", target: "out_y", label: "$$y(k)$$", kind: "data" },
        { id: "e5", source: "plant", target: "sensor", label: "Noisy Meas.", kind: "data" },
        { id: "e6", source: "sensor", target: "sum", label: "Feedback $$-\\hat{x}(k)$$", kind: "control" },
      ],
    };
  }

  // Default flagship IEEE system model: 6G RIS-Assisted Wireless Communication & Edge AI
  return {
    title: "RIS-Assisted 6G Wireless Communication & Edge Computing System Model",
    domain: "communications",
    direction: "RIGHT",
    columnMode,
    theme,
    useMathJax: true,
    groups: [
      { id: "g_tx", label: "Transmitter & Edge Intelligence", accent: "primary", dashed: true },
      { id: "g_env", label: "Smart Radio Environment", accent: "highlight", dashed: true },
      { id: "g_rx", label: "Multi-User Receivers", accent: "secondary", dashed: true },
    ],
    nodes: [
      { id: "mec", label: "MEC Server", sublabel: "DRL Beamforming", role: "icon", iconId: "server", groupId: "g_tx", accent: "primary" },
      { id: "bs", label: "6G Base Station (gNB)", sublabel: "$$M$$ Antennas", role: "icon", iconId: "base_station", groupId: "g_tx", accent: "primary" },
      { id: "ris", label: "Reconfigurable Intelligent Surface", sublabel: "$$N$$ Elements, $$\\mathbf{\\Theta}$$", role: "layer_stack", iconId: "layer_stack", groupId: "g_env", accent: "highlight" },
      { id: "channel", label: "Wireless Channel", sublabel: "$$\\mathbf{H}_d + \\mathbf{H}_r \\mathbf{\\Theta} \\mathbf{G}$$", role: "cloud", iconId: "cloud_network", groupId: "g_env", accent: "muted" },
      { id: "ue1", label: "Mobile UE 1", sublabel: "$$y_1$$", role: "icon", iconId: "mobile_ue", groupId: "g_rx", accent: "secondary" },
      { id: "ue2", label: "Connected Vehicle", sublabel: "V2X $$y_2$$", role: "icon", iconId: "vehicle", groupId: "g_rx", accent: "secondary" },
      { id: "csi", label: "CSI Estimator", sublabel: "$$\\hat{\\mathbf{H}}$$", role: "process", iconId: "process_block", groupId: "g_rx", accent: "neutral" },
    ],
    edges: [
      { id: "e1", source: "mec", target: "bs", label: "Precoder $$\\mathbf{W}$$", kind: "data" },
      { id: "e2", source: "bs", target: "ris", label: "$$\\mathbf{G}$$", kind: "wireless" },
      { id: "e3", source: "bs", target: "channel", label: "Direct $$\\mathbf{H}_d$$", kind: "wireless" },
      { id: "e4", source: "ris", target: "channel", label: "Reflected $$\\mathbf{H}_r$$", kind: "wireless" },
      { id: "e5", source: "channel", target: "ue1", label: "Downlink", kind: "wireless" },
      { id: "e6", source: "channel", target: "ue2", label: "Downlink", kind: "wireless" },
      { id: "e7", source: "ue1", target: "csi", kind: "data" },
      { id: "e8", source: "csi", target: "mec", label: "CSI Feedback", kind: "control" },
      { id: "e9", source: "mec", target: "ris", label: "Phase Shift $$\\mathbf{\\Theta}^*$$", kind: "control" },
    ],
  };
}
