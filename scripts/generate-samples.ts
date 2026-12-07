import fs from "node:fs";
import path from "node:path";
import { generateDiagram } from "../src/core/agent.js";

const SAMPLES = [
  {
    file: "01-6g-ris-wireless.drawio",
    prompt: "RIS-assisted 6G wireless communication with MEC server, base station, mobile UEs, and CSI feedback",
    theme: "ieee-blue-slate" as const,
  },
  {
    file: "02-federated-learning.drawio",
    prompt: "Privacy-preserving Federated Learning with distributed edge clients, DP encryption, and FedAvg server",
    theme: "ieee-okabe-ito" as const,
  },
  {
    file: "03-rag-transformer.drawio",
    prompt: "Retrieval-Augmented Multimodal Transformer architecture with vector knowledge base and composite loss",
    theme: "ieee-classic" as const,
  },
  {
    file: "04-mpc-control-monochrome.drawio",
    prompt: "Closed-loop Model Predictive Control (MPC) system with nonlinear plant and EKF state observer",
    theme: "ieee-monochrome" as const,
  },
];

async function main() {
  const outDir = path.resolve(process.cwd(), "samples");
  fs.mkdirSync(outDir, { recursive: true });

  for (const s of SAMPLES) {
    const res = await generateDiagram({
      prompt: s.prompt,
      theme: s.theme,
      columnMode: "double-column",
    });
    const outPath = path.join(outDir, s.file);
    fs.writeFileSync(outPath, res.xml, "utf-8");
    console.log(
      `✓ ${s.file} (${res.layout.width}x${res.layout.height}, ${res.layout.nodeCount} nodes, ${res.layout.edgeCount} edges, valid=${res.validation.passed})`
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
