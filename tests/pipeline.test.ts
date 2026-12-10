import { describe, it, expect } from "vitest";
import { ICON_CATALOG, resolveIconForNode, searchIcons } from "../src/core/icons.js";
import { compileSceneToDrawioXml } from "../src/core/scene.js";
import { createApp } from "../src/server/index.js";

describe("Verified draw.io Icon Catalog", () => {
  it("contains verified stencils across IEEE domains", () => {
    expect(ICON_CATALOG.length).toBeGreaterThanOrEqual(70);
    const ids = new Set(ICON_CATALOG.map((i) => i.id));
    expect(ids.size).toBe(ICON_CATALOG.length);
  });

  it("finds relevant stencils via semantic search", () => {
    expect(searchIcons("base station 6g")[0]?.id).toBe("base_station");
    expect(searchIcons("database replay buffer")[0]?.id).toBe("database");
    expect(searchIcons("transformer layers")[0]?.id).toBe("layer_stack");
    expect(searchIcons("summing junction adder")[0]?.id).toBe("summing_junction");
    expect(searchIcons("wifi 7 mlo dual band")[0]?.id).toBe("dual_mode_ap");
    expect(searchIcons("wlan controller wlc")[0]?.id).toBe("wlan_controller");
    expect(searchIcons("optical wdm router")[0]?.id).toBe("optical_router");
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

describe("Coordinate-Precise Scene Compiler", () => {
  it("compiles explicit coordinates, icon label placement, arrow ports, waypoints, and text placeholders", () => {
    const xml = compileSceneToDrawioXml({
      title: "BSS WLAN Test",
      theme: "ieee-blue-slate",
      page: { width: 1000, height: 600, background: "#FFFFFF", math: true },
      groups: [
        {
          id: "g1",
          label: "BSS 1",
          x: 40,
          y: 40,
          width: 400,
          height: 300,
          accent: "primary",
          dashed: true,
          labelAlign: "left",
        },
      ],
      nodes: [
        {
          id: "ap1",
          label: "AP 1",
          sublabel: "Ch. 1",
          x: 200,
          y: 100,
          width: 64,
          height: 54,
          role: "icon",
          iconId: "access_point",
          labelPlacement: "right",
          bold: true,
          rounded: true,
        },
        {
          id: "sta1",
          label: "STA 1",
          x: 200,
          y: 240,
          width: 64,
          height: 48,
          role: "icon",
          iconId: "laptop",
          labelPlacement: "bottom",
          rounded: true,
        },
      ],
      arrows: [
        {
          id: "e1",
          source: "ap1",
          target: "sta1",
          exitX: 0.5,
          exitY: 1,
          entryX: 0.5,
          entryY: 0,
          waypoints: [{ x: 232, y: 195 }],
          label: "802.11 RF",
          labelPosition: 0,
          labelOffset: { x: 40, y: 0 },
          kind: "wireless",
          routing: "orthogonal",
        },
      ],
      texts: [
        {
          id: "t1",
          text: "Fig. 1. Test BSS Diagram",
          x: 40,
          y: 360,
          width: 400,
          height: 30,
          fontSize: 13,
          bold: false,
          italic: false,
          align: "center",
          valign: "middle",
        },
      ],
    });

    expect(xml).toContain("<mxfile");
    expect(xml).toContain('math="1"');
    expect(xml).toContain("Times New Roman");
    expect(xml).toContain("labelPosition=right");
    expect(xml).toContain("exitX=0.5;exitDx=0;exitDy=0;exitY=1");
    expect(xml).toContain('<mxPoint x="232" y="195" />');
    expect(xml).toContain("802.11 RF");
    expect(xml).toContain("Fig. 1. Test BSS Diagram");
  });
});

describe("Two-Way Live Workspace Express Server", () => {
  it("serves health, icons, themes, and workspace endpoints", async () => {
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
      const health = (await healthRes.json()) as { ok: boolean; mode: string; iconCount: number };
      expect(health.ok).toBe(true);
      expect(health.mode).toBe("two-way-live-workspace");
      expect(health.iconCount).toBeGreaterThanOrEqual(30);

      const wsRes = await fetch(`${base}/api/workspace`);
      expect(wsRes.status).toBe(200);
      const ws = (await wsRes.json()) as { ok: boolean; xml: string };
      expect(ws.ok).toBe(true);
      expect(ws.xml).toContain("<mxGraphModel");

      const themesRes = await fetch(`${base}/api/themes`);
      expect(themesRes.status).toBe(200);
      const themes = (await themesRes.json()) as { themes: unknown[] };
      expect(themes.themes.length).toBe(4);
    } finally {
      server.close();
    }
  });
});
