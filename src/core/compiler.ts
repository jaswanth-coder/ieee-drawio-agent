import type { DiagramIR, DiagramNode, LayoutResult, PositionedEdge } from "./schema.js";
import { resolveIconForNode } from "./icons.js";
import { getIEEETheme, type IEEETheme } from "./themes.js";

function escapeXmlAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Formats a node's label + optional sublabel as clean draw.io HTML while
 * keeping MathJax delimiters ($$...$$ or \(...\)) intact.
 */
function formatNodeHtml(node: DiagramNode, theme: IEEETheme, labelBelow: boolean): string {
  const mainWeight = node.role === "module" || node.role === "model" ? "font-weight:600;" : "";
  const titleHtml = `<span style="font-size:${theme.nodeFontSize}pt;${mainWeight}">${escapeHtmlText(node.label)}</span>`;
  if (!node.sublabel) {
    return titleHtml;
  }
  const subColor = theme.id === "ieee-monochrome" ? "#333333" : "#4B5563";
  const subHtml = `<br/><span style="font-size:${theme.sublabelFontSize}pt;color:${subColor};font-style:italic;">${escapeHtmlText(node.sublabel)}</span>`;
  return labelBelow
    ? `<div style="line-height:1.15;text-align:center;">${titleHtml}${subHtml}</div>`
    : `<div style="line-height:1.2;text-align:center;">${titleHtml}${subHtml}</div>`;
}

function escapeHtmlText(text: string): string {
  // Preserve explicit <br> if present, escape raw < > &
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function buildNodeStyle(node: DiagramNode, theme: IEEETheme): {
  style: string;
  labelBelow: boolean;
} {
  const icon = resolveIconForNode(node);
  const swatch = theme.accents[node.accent] ?? theme.accents.neutral;
  const parts: string[] = [icon.baseStyle.replace(/;+$/, "")];

  if (icon.fillDriven) {
    parts.push(`fillColor=${swatch.iconFill}`);
    parts.push(`strokeColor=#FFFFFF`);
    parts.push(`strokeWidth=1.5`);
  } else {
    parts.push(`fillColor=${swatch.fill}`);
    parts.push(`strokeColor=${swatch.stroke}`);
    parts.push(`strokeWidth=${node.role === "module" ? theme.strokeWidth + 0.45 : theme.strokeWidth}`);
  }

  parts.push(`fontFamily=${theme.fontFamily}`);
  parts.push(`fontSize=${theme.nodeFontSize}`);
  parts.push(`fontColor=${swatch.font}`);

  if (icon.labelBelow) {
    parts.push("verticalLabelPosition=bottom");
    parts.push("verticalAlign=top");
    parts.push("align=center");
    parts.push("spacingTop=4");
  } else {
    parts.push("align=center");
    parts.push("verticalAlign=middle");
    parts.push("spacing=5");
  }

  return { style: parts.join(";") + ";", labelBelow: icon.labelBelow };
}

function buildGroupStyle(
  accent: "primary" | "secondary" | "neutral" | "highlight" | "muted",
  dashed: boolean,
  theme: IEEETheme
): string {
  const swatch = theme.accents[accent] ?? theme.accents.neutral;
  const parts = [
    "rounded=1",
    "arcSize=6",
    "whiteSpace=wrap",
    "html=1",
    "container=1",
    "collapsible=0",
    `fillColor=${swatch.groupFill}`,
    `strokeColor=${swatch.groupStroke}`,
    `strokeWidth=${theme.groupStrokeWidth}`,
    dashed ? "dashed=1;dashPattern=6 4" : "dashed=0",
    `fontFamily=${theme.fontFamily}`,
    `fontSize=${theme.groupFontSize}`,
    "fontStyle=1",
    `fontColor=${swatch.stroke}`,
    "align=left",
    "verticalAlign=top",
    "spacingLeft=10",
    "spacingTop=6",
  ];
  return parts.join(";") + ";";
}

function buildEdgeStyle(edge: PositionedEdge, theme: IEEETheme): string {
  const parts = [
    "edgeStyle=orthogonalEdgeStyle",
    "rounded=0",
    "orthogonalLoop=1",
    "jettySize=auto",
    "html=1",
    `fontFamily=${theme.fontFamily}`,
    `fontSize=${theme.edgeFontSize}`,
    "fontColor=#111827",
    "labelBackgroundColor=#FFFFFF",
    "labelBorderColor=none",
    `strokeWidth=${theme.edgeStrokeWidth}`,
  ];

  if (edge.kind === "control") {
    parts.push(`strokeColor=${theme.controlEdgeColor}`);
    parts.push("dashed=1");
    parts.push("dashPattern=5 4");
    parts.push("endArrow=open");
    parts.push("endFill=0");
    parts.push("endSize=7");
  } else if (edge.kind === "wireless") {
    parts.push(`strokeColor=${theme.wirelessEdgeColor}`);
    parts.push("dashed=1");
    parts.push("dashPattern=2 3");
    parts.push("endArrow=classic");
    parts.push("endFill=1");
    parts.push("endSize=6");
  } else if (edge.kind === "bidirectional") {
    parts.push(`strokeColor=${theme.edgeColor}`);
    parts.push("startArrow=classic");
    parts.push("startFill=1");
    parts.push("startSize=6");
    parts.push("endArrow=classic");
    parts.push("endFill=1");
    parts.push("endSize=6");
  } else {
    // Primary data flow
    parts.push(`strokeColor=${theme.edgeColor}`);
    parts.push("endArrow=classic");
    parts.push("endFill=1");
    parts.push("endSize=6");
  }

  return parts.join(";") + ";";
}

/**
 * Compiles DiagramIR + ELK LayoutResult into a native, 100% editable draw.io
 * mxfile XML document with IEEE styling and MathJax support.
 */
export function compileToDrawioXml(ir: DiagramIR, layout: LayoutResult): string {
  const theme = getIEEETheme(ir.theme);
  const pageWidth = Math.max(layout.width + 60, ir.columnMode === "single-column" ? 480 : 840);
  const pageHeight = Math.max(layout.height + 60, 420);

  // Map semantic IDs to clean draw.io cell IDs (avoid colliding with "0" and "1")
  const cellIdMap = new Map<string, string>();
  const toCellId = (semanticId: string) => {
    let cid = cellIdMap.get(semanticId);
    if (!cid) {
      cid = `c_${semanticId.replace(/[^a-zA-Z0-9_-]/g, "_")}`;
      cellIdMap.set(semanticId, cid);
    }
    return cid;
  };

  const cells: string[] = [];

  // Root layer cells required by mxGraph
  cells.push(`        <mxCell id="0" />`);
  cells.push(`        <mxCell id="1" parent="0" />`);

  // 1. Emit subsystem groups first (so they render behind child nodes)
  for (const group of ir.groups) {
    const box = layout.groups.get(group.id);
    if (!box) continue;
    const cellId = toCellId(group.id);
    const parentCellId = box.parentId ? toCellId(box.parentId) : "1";
    const style = buildGroupStyle(group.accent, group.dashed, theme);
    const value = escapeXmlAttr(group.label);

    cells.push(
      `        <mxCell id="${escapeXmlAttr(cellId)}" value="${value}" style="${escapeXmlAttr(style)}" vertex="1" parent="${escapeXmlAttr(parentCellId)}">` +
        `\n          <mxGeometry x="${box.x}" y="${box.y}" width="${box.width}" height="${box.height}" as="geometry" />` +
        `\n        </mxCell>`
    );
  }

  // 2. Emit nodes (icons, boxes, models, storage, junctions)
  for (const node of ir.nodes) {
    const box = layout.nodes.get(node.id);
    if (!box) continue;
    const cellId = toCellId(node.id);
    const parentCellId = box.parentId ? toCellId(box.parentId) : "1";
    const { style, labelBelow } = buildNodeStyle(node, theme);
    const htmlValue = formatNodeHtml(node, theme, labelBelow);

    cells.push(
      `        <mxCell id="${escapeXmlAttr(cellId)}" value="${escapeXmlAttr(htmlValue)}" style="${escapeXmlAttr(style)}" vertex="1" parent="${escapeXmlAttr(parentCellId)}">` +
        `\n          <mxGeometry x="${box.x}" y="${box.y}" width="${box.width}" height="${box.height}" as="geometry" />` +
        `\n        </mxCell>`
    );
  }

  // 3. Emit orthogonal edges (attached to layer "1" so cross-group edges route cleanly)
  for (const edge of layout.edges) {
    const sourceCellId = toCellId(edge.source);
    const targetCellId = toCellId(edge.target);
    const edgeCellId = toCellId(`edge_${edge.id}`);
    const style = buildEdgeStyle(edge, theme);
    const labelValue = edge.label
      ? escapeXmlAttr(`<span style="font-style:italic;">${escapeHtmlText(edge.label)}</span>`)
      : "";

    let geoInner = "";
    if (edge.waypoints.length > 0) {
      const pts = edge.waypoints
        .map((p) => `            <mxPoint x="${p.x}" y="${p.y}" />`)
        .join("\n");
      geoInner = `\n          <Array as="points">\n${pts}\n          </Array>\n        `;
    }

    const geometryTag = geoInner
      ? `<mxGeometry relative="1" as="geometry">${geoInner}</mxGeometry>`
      : `<mxGeometry relative="1" as="geometry" />`;

    cells.push(
      `        <mxCell id="${escapeXmlAttr(edgeCellId)}" value="${labelValue}" style="${escapeXmlAttr(style)}" edge="1" parent="1" source="${escapeXmlAttr(sourceCellId)}" target="${escapeXmlAttr(targetCellId)}">` +
        `\n          ${geometryTag}` +
        `\n        </mxCell>`
    );
  }

  const diagramName = escapeXmlAttr(ir.title.slice(0, 80));
  const mathFlag = ir.useMathJax ? "1" : "0";

  return [
    `<mxfile host="ieee-drawio-agent" modified="${new Date().toISOString()}" agent="IEEE-Drawio-Agent/1.0" version="24.7.17" type="device">`,
    `  <diagram id="ieee-system-model" name="${diagramName}">`,
    `    <mxGraphModel dx="${pageWidth}" dy="${pageHeight}" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="${pageWidth}" pageHeight="${pageHeight}" math="${mathFlag}" shadow="0" background="${theme.backgroundColor}">`,
    `      <root>`,
    ...cells,
    `      </root>`,
    `    </mxGraphModel>`,
    `  </diagram>`,
    `</mxfile>`,
  ].join("\n");
}
