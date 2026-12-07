import { describe, it, expect } from "vitest";
import { ICON_CATALOG, resolveIconForNode, searchIcons } from "../src/core/icons.js";
import { generateDiagram, refineDiagram } from "../src/core/agent.js";
import { createApp } from "../src/server/index.js";

describe("Verified draw.io Icon Catalog", () => {
  it("contains verified stencils across all IEEE domains", () => {
    expect(ICON_CATALOG.length).toBeGreaterThanOrEqual(30);
    const ids = new Set(ICON_CATALOG.map((i) => i.id));
    expect(ids.size).toBe(ICON_CATALOG.length);
  });

  it("finds relevant stencils via semantic search", () => {
    expect(searchIcons("base station 6g")[0]?.id).toBe("base_station");
    expect(searchIcons("database replay buffer")[0]?.id).toBe("database");
    expect(searchIcons("transformer layers")[0]?.id).toBe("layer_stack");
    expect(searchIcons("summing junction adder")[0]?.id).toBe("summing_junction");
  });

  it("never fails on hallucinated iconId and falls back to a verified stencil", () => {
    const resolved = resolveIconForNode({
      label: "Edge MEC Server",
      role: "icon",
      iconId: "nonexistent_hallucinated_icon",
    });
    expect(resolved.id).toBe("server");
    expect(resolved.baseStyle).toContain("shape=");
  });
});

describe("IEEE Agentic Pipeline (Layout + Compiler + Validator)", () => {
  const benchmarks = [
    { name: "6G RIS Wireless", prompt: "RIS-assisted 6G wireless communication with MEC server and UEs" },
    { name: "Federated Learning", prompt: "Privacy-preserving Federated Learning with mobile clients and DP" },
    { name: "RAG Transformer", prompt: "Retrieval-Augmented Multimodal Transformer deep learning architecture" },
    { name: "MPC Control Loop", prompt: "Closed-loop Model Predictive Control (MPC) with nonlinear plant" },
  ];

  for (const bench of benchmarks) {
    it(`generates valid, non-overlapping draw.io XML for ${bench.name}`, async () => {
      const result = await generateDiagram({
        prompt: bench.prompt,
        theme: "ieee-blue-slate",
        columnMode: "double-column",
      });

      expect(result.validation.passed).toBe(true);
      expect(result.validation.issues.filter((i) => i.severity === "error")).toHaveLength(0);
      expect(result.xml).toContain("<mxfile");
      expect(result.xml).toContain('math="1"');
      expect(result.xml).toContain("Times New Roman");
      expect(result.xml).toContain("edgeStyle=orthogonalEdgeStyle");
      expect(result.layout.nodeCount).toBeGreaterThanOrEqual(6);
      expect(result.layout.edgeCount).toBeGreaterThanOrEqual(5);
    });
  }

  it("supports iterative refinement (theme + direction switch)", async () => {
    const initial = await generateDiagram({
      prompt: "RIS-assisted 6G wireless system",
      theme: "ieee-blue-slate",
    });

    const refined = await refineDiagram({
      currentIr: initial.ir,
      instruction: "Switch to monochrome grayscale for IEEE print and make it vertical top to bottom",
    });

    expect(refined.ir.theme).toBe("ieee-monochrome");
    expect(refined.ir.direction).toBe("DOWN");
    expect(refined.validation.passed).toBe(true);
    expect(refined.xml).toContain("strokeColor=#000000");
  });
});

describe("Express API Server", () => {
  it("serves health, icons, themes, and generate endpoints", async () => {
    const app = createApp();
    const server = await new Promise<import("node:http").Server>((resolve) => {
      const s = app.listen(0, () => resolve(s));
    });

    try {
      const addr = server.address();
      const port = typeof addr === "object" && addr ? addr.port : 0;
      const base = `http://127.0.0.1:${port}`;

      const healthRes = await fetch(`${base}/api/health`);
      expect(healthRes.status).toBe(200);
      const health = (await healthRes.json()) as { ok: boolean; iconCount: number };
      expect(health.ok).toBe(true);
      expect(health.iconCount).toBeGreaterThanOrEqual(30);

      const genRes = await fetch(`${base}/api/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: "Federated Learning privacy architecture",
          theme: "ieee-okabe-ito",
          columnMode: "double-column",
        }),
      });
      expect(genRes.status).toBe(200);
      const gen = (await genRes.json()) as { xml: string; validation: { passed: boolean } };
      expect(gen.validation.passed).toBe(true);
      expect(gen.xml).toContain("<mxGraphModel");
    } finally {
      server.close();
    }
  });
});
