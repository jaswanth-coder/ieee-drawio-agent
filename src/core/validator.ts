import type { DiagramIR, LayoutResult, PositionedBox, ValidationIssue } from "./schema.js";

function computeAbsoluteBoxes(layout: LayoutResult): Map<string, PositionedBox> {
  const abs = new Map<string, PositionedBox>();

  function resolveGroup(id: string): PositionedBox | undefined {
    if (abs.has(id)) return abs.get(id);
    const box = layout.groups.get(id);
    if (!box) return undefined;
    if (!box.parentId) {
      abs.set(id, { ...box });
      return abs.get(id);
    }
    const parentAbs = resolveGroup(box.parentId);
    const resolved: PositionedBox = {
      ...box,
      x: (parentAbs?.x ?? 0) + box.x,
      y: (parentAbs?.y ?? 0) + box.y,
    };
    abs.set(id, resolved);
    return resolved;
  }

  for (const id of layout.groups.keys()) {
    resolveGroup(id);
  }

  for (const [id, box] of layout.nodes.entries()) {
    const parentAbs = box.parentId ? abs.get(box.parentId) : undefined;
    abs.set(id, {
      ...box,
      x: (parentAbs?.x ?? 0) + box.x,
      y: (parentAbs?.y ?? 0) + box.y,
    });
  }

  return abs;
}

function boxesOverlap(a: PositionedBox, b: PositionedBox, margin = 2): boolean {
  return (
    a.x < b.x + b.width - margin &&
    a.x + a.width > b.x + margin &&
    a.y < b.y + b.height - margin &&
    a.y + a.height > b.y + margin
  );
}

/**
 * Deterministic geometry & structural quality check for IEEE diagrams.
 */
export function validateDiagram(
  ir: DiagramIR,
  layout: LayoutResult,
  xml: string
): { passed: boolean; issues: ValidationIssue[] } {
  const issues: ValidationIssue[] = [];
  const absBoxes = computeAbsoluteBoxes(layout);

  // 1. Check node-node overlaps
  const nodeBoxes = Array.from(layout.nodes.keys())
    .map((id) => absBoxes.get(id)!)
    .filter(Boolean);

  for (let i = 0; i < nodeBoxes.length; i++) {
    for (let j = i + 1; j < nodeBoxes.length; j++) {
      if (boxesOverlap(nodeBoxes[i], nodeBoxes[j])) {
        issues.push({
          severity: "error",
          code: "NODE_OVERLAP",
          message: `Nodes "${nodeBoxes[i].id}" and "${nodeBoxes[j].id}" overlap.`,
          cellIds: [nodeBoxes[i].id, nodeBoxes[j].id],
        });
      }
    }
  }

  // 2. Check every child node stays inside its parent group
  for (const [nodeId, relBox] of layout.nodes.entries()) {
    if (!relBox.parentId) continue;
    const parentGroup = layout.groups.get(relBox.parentId);
    if (!parentGroup) continue;
    if (
      relBox.x < 0 ||
      relBox.y < 0 ||
      relBox.x + relBox.width > parentGroup.width + 2 ||
      relBox.y + relBox.height > parentGroup.height + 2
    ) {
      issues.push({
        severity: "warning",
        code: "NODE_OUTSIDE_GROUP",
        message: `Node "${nodeId}" extends outside parent group "${relBox.parentId}".`,
        cellIds: [nodeId, relBox.parentId],
      });
    }
  }

  // 3. Check orphan edges
  const validIds = new Set([...ir.nodes.map((n) => n.id), ...ir.groups.map((g) => g.id)]);
  for (const edge of ir.edges) {
    if (!validIds.has(edge.source) || !validIds.has(edge.target)) {
      issues.push({
        severity: "error",
        code: "ORPHAN_EDGE",
        message: `Edge "${edge.id}" references missing endpoint (${edge.source} -> ${edge.target}).`,
        cellIds: [edge.id],
      });
    }
  }

  // 4. Check IEEE aspect ratio sanity (flag extreme skinny diagrams)
  const aspect = layout.width / Math.max(1, layout.height);
  if (aspect > 4.5 || aspect < 0.25) {
    issues.push({
      severity: "warning",
      code: "EXTREME_ASPECT_RATIO",
      message: `Diagram aspect ratio (${aspect.toFixed(2)}) may be awkward for an IEEE column.`,
    });
  }

  // 5. Check XML structure basics
  if (!xml.includes("<mxfile") || !xml.includes("<mxGraphModel") || !xml.includes("</mxfile>")) {
    issues.push({
      severity: "error",
      code: "INVALID_XML",
      message: "Compiled draw.io XML is missing required mxfile/mxGraphModel wrapper.",
    });
  }

  const passed = issues.every((i) => i.severity !== "error");
  return { passed, issues };
}
