import { z } from "zod";
import { IEEE_THEMES } from "./themes.js";
import { ICON_BY_ID, resolveIconForNode } from "./icons.js";
import { IEEEThemeIdSchema } from "./schema.js";

const PointSchema = z.object({
  x: z.number(),
  y: z.number(),
});

const AccentSchema = z.enum(["primary", "secondary", "neutral", "highlight", "muted"]).default("primary");

export const SceneGroupSchema = z.object({
  id: z.string().min(1),
  label: z.string().default(""),
  x: z.number(),
  y: z.number(),
  width: z.number().positive(),
  height: z.number().positive(),
  accent: AccentSchema.optional(),
  dashed: z.boolean().default(true),
  fill: z.string().optional(),
  stroke: z.string().optional(),
  strokeWidth: z.number().optional(),
  fontSize: z.number().optional(),
  labelAlign: z.enum(["left", "center", "right"]).default("left"),
});

export const SceneNodeSchema = z.object({
  id: z.string().min(1),
  label: z.string(),
  sublabel: z.string().optional(),
  x: z.number(),
  y: z.number(),
  width: z.number().positive(),
  height: z.number().positive(),
  role: z
    .enum(["block", "icon", "process", "storage", "decision", "operator", "actor"])
    .default("block"),
  iconId: z.string().optional(),
  accent: AccentSchema.optional(),
  fill: z.string().optional(),
  stroke: z.string().optional(),
  strokeWidth: z.number().optional(),
  fontColor: z.string().optional(),
  fontSize: z.number().optional(),
  sublabelFontSize: z.number().optional(),
  labelPlacement: z.enum(["bottom", "top", "left", "right"]).default("bottom"),
  bold: z.boolean().optional(),
  dashed: z.boolean().optional(),
  rounded: z.boolean().default(true),
  extraStyle: z.string().optional(),
});

export const SceneTextSchema = z.object({
  id: z.string().min(1),
  text: z.string(),
  x: z.number(),
  y: z.number(),
  width: z.number().positive(),
  height: z.number().positive(),
  fontSize: z.number().default(11),
  fontFamily: z.string().optional(),
  color: z.string().optional(),
  bold: z.boolean().default(false),
  italic: z.boolean().default(false),
  align: z.enum(["left", "center", "right"]).default("center"),
  valign: z.enum(["top", "middle", "bottom"]).default("middle"),
  fill: z.string().optional(),
  stroke: z.string().optional(),
});

export const SceneArrowSchema = z.object({
  id: z.string().min(1),
  source: z.string().optional(),
  target: z.string().optional(),
  sourcePoint: PointSchema.optional(),
  targetPoint: PointSchema.optional(),
  exitX: z.number().min(0).max(1).optional(),
  exitY: z.number().min(0).max(1).optional(),
  entryX: z.number().min(0).max(1).optional(),
  entryY: z.number().min(0).max(1).optional(),
  waypoints: z.array(PointSchema).default([]),
  label: z.string().optional(),
  /** Position along the edge: -1 = source, 0 = center, 1 = target */
  labelPosition: z.number().min(-1).max(1).default(0),
  /** Pixel offset (x, y) from the anchor along the edge */
  labelOffset: PointSchema.optional(),
  kind: z.enum(["data", "control", "wireless", "feedback", "bidirectional"]).default("data"),
  routing: z.enum(["orthogonal", "straight", "curved"]).default("orthogonal"),
  color: z.string().optional(),
  strokeWidth: z.number().optional(),
  dashed: z.boolean().optional(),
  startArrow: z.string().optional(),
  endArrow: z.string().optional(),
  fontSize: z.number().optional(),
});

export const CoordinateSceneSchema = z.object({
  title: z.string().default("Diagram"),
  theme: IEEEThemeIdSchema.default("ieee-blue-slate"),
  page: z
    .object({
      width: z.number().positive().default(1100),
      height: z.number().positive().default(680),
      background: z.string().default("#FFFFFF"),
      math: z.boolean().default(true),
    })
    .default({}),
  groups: z.array(SceneGroupSchema).default([]),
  nodes: z.array(SceneNodeSchema).default([]),
  texts: z.array(SceneTextSchema).default([]),
  arrows: z.array(SceneArrowSchema).default([]),
});

export type CoordinateScene = z.infer<typeof CoordinateSceneSchema>;
export type CoordinateSceneInput = z.input<typeof CoordinateSceneSchema>;

function escXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function formatRichLabel(label: string, sublabel: string | undefined, subSize: number, bold?: boolean): string {
  const safeMain = label.replace(/\n/g, "<br/>");
  const mainHtml = bold ? `<b>${safeMain}</b>` : safeMain;
  if (!sublabel) return mainHtml;
  const safeSub = sublabel.replace(/\n/g, "<br/>");
  return `${mainHtml}<br/><font style="font-size:${subSize}px;color:#4B5563;">${safeSub}</font>`;
}

/**
 * Compiles a CoordinateScene with explicit (x, y, w, h), port anchors, waypoints,
 * and text placeholders into native, 100% editable draw.io <mxfile> XML.
 */
export function compileSceneToDrawioXml(input: CoordinateSceneInput): string {
  const scene = CoordinateSceneSchema.parse(input);
  const theme = IEEE_THEMES[scene.theme];
  const cells: string[] = [];

  cells.push(`        <mxCell id="0" />`);
  cells.push(`        <mxCell id="1" parent="0" />`);

  // 1. Groups / Containers (rendered behind nodes)
  for (const grp of scene.groups) {
    const swatch = theme.accents[grp.accent ?? "neutral"];
    const fill = grp.fill ?? swatch.groupFill;
    const stroke = grp.stroke ?? swatch.groupStroke;
    const sw = grp.strokeWidth ?? theme.groupStrokeWidth;
    const fs = grp.fontSize ?? theme.groupFontSize;
    const dash = grp.dashed ? "dashed=1;dashPattern=6 4;" : "dashed=0;";
    const style = [
      "rounded=1",
      "arcSize=6",
      "whiteSpace=wrap",
      "html=1",
      `fillColor=${fill}`,
      `strokeColor=${stroke}`,
      `strokeWidth=${sw}`,
      dash,
      `fontFamily=${theme.fontFamily}`,
      `fontSize=${fs}`,
      "fontStyle=1",
      `fontColor=${swatch.font}`,
      `align=${grp.labelAlign}`,
      "verticalAlign=top",
      "spacingTop=6",
      "spacingLeft=10",
      "spacingRight=10",
    ]
      .filter(Boolean)
      .join(";");

    cells.push(
      `        <mxCell id="${escXml(grp.id)}" value="${escXml(grp.label)}" style="${escXml(style)}" vertex="1" parent="1">\n` +
        `          <mxGeometry x="${grp.x}" y="${grp.y}" width="${grp.width}" height="${grp.height}" as="geometry" />\n` +
        `        </mxCell>`
    );
  }

  // 2. Nodes (blocks, icons, storage, decisions, operators)
  for (const node of scene.nodes) {
    const swatch = theme.accents[node.accent ?? "primary"];
    const fill = node.fill ?? swatch.fill;
    const stroke = node.stroke ?? swatch.stroke;
    const fontColor = node.fontColor ?? swatch.font;
    const sw = node.strokeWidth ?? theme.strokeWidth;
    const fs = node.fontSize ?? theme.nodeFontSize;

    let style: string;
    const isIcon = node.role === "icon" || node.role === "actor" || (node.iconId && ICON_BY_ID.has(node.iconId));

    if (isIcon) {
      const iconEntry = resolveIconForNode({
        label: node.label,
        role: node.role,
        iconId: node.iconId,
      });
      const placementStyles =
        node.labelPlacement === "right"
          ? ["labelPosition=right", "verticalLabelPosition=middle", "align=left", "verticalAlign=middle", "spacingLeft=8"]
          : node.labelPlacement === "left"
            ? ["labelPosition=left", "verticalLabelPosition=middle", "align=right", "verticalAlign=middle", "spacingRight=8"]
            : node.labelPlacement === "top"
              ? ["labelPosition=center", "verticalLabelPosition=top", "align=center", "verticalAlign=bottom", "spacingBottom=6"]
              : ["labelPosition=center", "verticalLabelPosition=bottom", "align=center", "verticalAlign=top", "spacingTop=6"];
      const isCiscoIcon = iconEntry.baseStyle.includes("mxgraph.cisco.");
      const isCisco19Icon = iconEntry.baseStyle.includes("mxgraph.cisco19.");
      const iconFillColor = node.fill ?? (iconEntry.fillDriven ? swatch.iconFill : swatch.fill);
      const iconStrokeColor = node.stroke ?? (isCisco19Icon ? "none" : isCiscoIcon ? "#FFFFFF" : stroke);
      style = [
        iconEntry.baseStyle,
        `fillColor=${iconFillColor}`,
        `strokeColor=${iconStrokeColor}`,
        `strokeWidth=${sw}`,
        `fontFamily=${theme.fontFamily}`,
        `fontSize=${fs}`,
        `fontColor=${fontColor}`,
        ...placementStyles,
        "html=1",
        "whiteSpace=wrap",
        node.extraStyle ?? "",
      ]
        .filter(Boolean)
        .join(";");
    } else if (node.role === "storage") {
      style = [
        "shape=cylinder3",
        "whiteSpace=wrap",
        "html=1",
        "boundedLbl=1",
        "backgroundOutline=1",
        "size=12",
        `fillColor=${fill}`,
        `strokeColor=${stroke}`,
        `strokeWidth=${sw}`,
        `fontFamily=${theme.fontFamily}`,
        `fontSize=${fs}`,
        `fontColor=${fontColor}`,
        node.extraStyle ?? "",
      ]
        .filter(Boolean)
        .join(";");
    } else if (node.role === "decision") {
      style = [
        "rhombus",
        "whiteSpace=wrap",
        "html=1",
        `fillColor=${fill}`,
        `strokeColor=${stroke}`,
        `strokeWidth=${sw}`,
        `fontFamily=${theme.fontFamily}`,
        `fontSize=${fs}`,
        `fontColor=${fontColor}`,
        node.extraStyle ?? "",
      ]
        .filter(Boolean)
        .join(";");
    } else if (node.role === "operator") {
      style = [
        "ellipse",
        "whiteSpace=wrap",
        "html=1",
        "aspect=fixed",
        `fillColor=${fill}`,
        `strokeColor=${stroke}`,
        `strokeWidth=${sw}`,
        `fontFamily=${theme.fontFamily}`,
        `fontSize=${fs + 1}`,
        "fontStyle=1",
        `fontColor=${fontColor}`,
        node.extraStyle ?? "",
      ]
        .filter(Boolean)
        .join(";");
    } else {
      style = [
        node.rounded ? "rounded=1;arcSize=10" : "rounded=0",
        "whiteSpace=wrap",
        "html=1",
        `fillColor=${fill}`,
        `strokeColor=${stroke}`,
        `strokeWidth=${sw}`,
        node.dashed ? "dashed=1;dashPattern=5 3" : "",
        `fontFamily=${theme.fontFamily}`,
        `fontSize=${fs}`,
        `fontColor=${fontColor}`,
        "align=center",
        "verticalAlign=middle",
        "spacing=4",
        node.extraStyle ?? "",
      ]
        .filter(Boolean)
        .join(";");
    }

    const subFs = node.sublabelFontSize ?? Math.max(theme.sublabelFontSize, Math.round(fs - 1.5));
    const htmlValue = formatRichLabel(node.label, node.sublabel, subFs, node.bold);
    cells.push(
      `        <mxCell id="${escXml(node.id)}" value="${escXml(htmlValue)}" style="${escXml(style)}" vertex="1" parent="1">\n` +
        `          <mxGeometry x="${node.x}" y="${node.y}" width="${node.width}" height="${node.height}" as="geometry" />\n` +
        `        </mxCell>`
    );
  }

  // 3. Arrows (exact ports, waypoints, and label offsets)
  for (const arrow of scene.arrows) {
    let color = arrow.color ?? theme.edgeColor;
    let dashed = arrow.dashed ?? false;
    let startArrow = arrow.startArrow ?? "none";
    let endArrow = arrow.endArrow ?? "block";

    if (arrow.kind === "control" || arrow.kind === "feedback") {
      color = arrow.color ?? theme.controlEdgeColor;
      dashed = arrow.dashed ?? true;
    } else if (arrow.kind === "wireless") {
      color = arrow.color ?? theme.wirelessEdgeColor;
      dashed = arrow.dashed ?? true;
    } else if (arrow.kind === "bidirectional") {
      startArrow = arrow.startArrow ?? "block";
      endArrow = arrow.endArrow ?? "block";
    }

    const routingStyle =
      arrow.routing === "straight"
        ? "edgeStyle=none;rounded=0"
        : arrow.routing === "curved"
          ? "edgeStyle=orthogonalEdgeStyle;curved=1"
          : "edgeStyle=orthogonalEdgeStyle;rounded=1;orthogonalLoop=1;jettySize=auto";

    const arrowStrokeWidth = arrow.strokeWidth ?? Math.max(1.6, theme.edgeStrokeWidth);
    const arrowHeadSize = arrowStrokeWidth >= 1.8 ? 8 : 7;

    const styleParts = [
      routingStyle,
      "html=1",
      `strokeColor=${color}`,
      `strokeWidth=${arrowStrokeWidth}`,
      dashed ? "dashed=1;dashPattern=6 4" : "",
      `endArrow=${endArrow}`,
      endArrow !== "none" ? `endFill=1;endSize=${arrowHeadSize}` : "",
      `startArrow=${startArrow}`,
      startArrow !== "none" ? `startFill=1;startSize=${arrowHeadSize}` : "",
      `fontFamily=${theme.fontFamily}`,
      `fontSize=${arrow.fontSize ?? theme.edgeFontSize}`,
      `fontColor=${color}`,
      "labelBackgroundColor=#FFFFFF",
    ];

    if (arrow.exitX !== undefined) styleParts.push(`exitX=${arrow.exitX};exitDx=0;exitDy=0`);
    if (arrow.exitY !== undefined) styleParts.push(`exitY=${arrow.exitY}`);
    if (arrow.entryX !== undefined) styleParts.push(`entryX=${arrow.entryX};entryDx=0;entryDy=0`);
    if (arrow.entryY !== undefined) styleParts.push(`entryY=${arrow.entryY}`);

    const style = styleParts.filter(Boolean).join(";");

    const attrs = [`id="${escXml(arrow.id)}"`, `style="${escXml(style)}"`, `edge="1"`, `parent="1"`];
    if (arrow.source) attrs.push(`source="${escXml(arrow.source)}"`);
    if (arrow.target) attrs.push(`target="${escXml(arrow.target)}"`);
    // Attach label directly if no custom offset is needed, else use an explicit edgeLabel child cell
    const hasCustomLabelPos = Boolean(arrow.label && (arrow.labelOffset || arrow.labelPosition !== 0));
    if (arrow.label && !hasCustomLabelPos) {
      attrs.push(`value="${escXml(arrow.label)}"`);
    } else {
      attrs.push(`value=""`);
    }

    const geomChildren: string[] = [];
    if (arrow.sourcePoint) {
      geomChildren.push(`            <mxPoint x="${arrow.sourcePoint.x}" y="${arrow.sourcePoint.y}" as="sourcePoint" />`);
    }
    if (arrow.targetPoint) {
      geomChildren.push(`            <mxPoint x="${arrow.targetPoint.x}" y="${arrow.targetPoint.y}" as="targetPoint" />`);
    }
    if (arrow.waypoints.length > 0) {
      const pts = arrow.waypoints
        .map((p) => `              <mxPoint x="${p.x}" y="${p.y}" />`)
        .join("\n");
      geomChildren.push(`            <Array as="points">\n${pts}\n            </Array>`);
    }

    if (geomChildren.length > 0) {
      cells.push(
        `        <mxCell ${attrs.join(" ")}>\n` +
          `          <mxGeometry relative="1" as="geometry">\n` +
          `${geomChildren.join("\n")}\n` +
          `          </mxGeometry>\n` +
          `        </mxCell>`
      );
    } else {
      cells.push(
        `        <mxCell ${attrs.join(" ")}>\n` +
          `          <mxGeometry relative="1" as="geometry" />\n` +
          `        </mxCell>`
      );
    }

    if (hasCustomLabelPos && arrow.label) {
      const lblStyle = [
        "edgeLabel",
        "html=1",
        "align=center",
        "verticalAlign=middle",
        "resizable=0",
        "points=[]",
        `fontFamily=${theme.fontFamily}`,
        `fontSize=${arrow.fontSize ?? theme.edgeFontSize}`,
        `fontColor=${color}`,
        "labelBackgroundColor=#FFFFFF",
      ].join(";");
      const ox = arrow.labelOffset?.x ?? 0;
      const oy = arrow.labelOffset?.y ?? 0;
      cells.push(
        `        <mxCell id="${escXml(arrow.id)}_lbl" value="${escXml(arrow.label)}" style="${escXml(lblStyle)}" vertex="1" connectable="0" parent="${escXml(arrow.id)}">\n` +
          `          <mxGeometry x="${arrow.labelPosition}" relative="1" as="geometry">\n` +
          `            <mxPoint x="${ox}" y="${oy}" as="offset" />\n` +
          `          </mxGeometry>\n` +
          `        </mxCell>`
      );
    }
  }

  // 4. Standalone Text Placeholders (titles, equations, callouts, annotations)
  for (const txt of scene.texts) {
    let fontStyle = 0;
    if (txt.bold) fontStyle += 1;
    if (txt.italic) fontStyle += 2;

    const style = [
      "text",
      "html=1",
      "whiteSpace=wrap",
      `fillColor=${txt.fill ?? "none"}`,
      `strokeColor=${txt.stroke ?? "none"}`,
      `fontFamily=${txt.fontFamily ?? theme.fontFamily}`,
      `fontSize=${txt.fontSize}`,
      `fontStyle=${fontStyle}`,
      `fontColor=${txt.color ?? "#111827"}`,
      `align=${txt.align}`,
      `verticalAlign=${txt.valign}`,
    ].join(";");

    cells.push(
      `        <mxCell id="${escXml(txt.id)}" value="${escXml(txt.text.replace(/\n/g, "<br/>"))}" style="${escXml(style)}" vertex="1" parent="1">\n` +
        `          <mxGeometry x="${txt.x}" y="${txt.y}" width="${txt.width}" height="${txt.height}" as="geometry" />\n` +
        `        </mxCell>`
    );
  }

  return [
    `<mxfile host="app.diagrams.net" agent="ieee-drawio-coordinate-engine" version="24.7.0">`,
    `  <diagram id="scene-1" name="${escXml(scene.title)}">`,
    `    <mxGraphModel dx="1200" dy="800" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="${scene.page.width}" pageHeight="${scene.page.height}" math="${scene.page.math ? "1" : "0"}" shadow="0" background="${escXml(scene.page.background)}">`,
    `      <root>`,
    ...cells,
    `      </root>`,
    `    </mxGraphModel>`,
    `  </diagram>`,
    `</mxfile>`,
  ].join("\n");
}
