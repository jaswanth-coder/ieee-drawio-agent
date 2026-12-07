import ELK, { type ElkNode, type ElkExtendedEdge } from "elkjs";
import type {
  DiagramIR,
  DiagramNode,
  LayoutPoint,
  LayoutResult,
  PositionedBox,
  PositionedEdge,
} from "./schema.js";
import { resolveIconForNode } from "./icons.js";

const elk = new ELK();

/**
 * Estimates visual text width (handles LaTeX math tokens more accurately than raw char length).
 */
function estimateVisibleTextLength(text: string): number {
  const cleaned = text
    .replace(/\$\$/g, "")
    .replace(/\$/g, "")
    .replace(/\\(mathbf|mathcal|mathrm|text|hat|tilde|bar|vec|boldsymbol)\{([^}]*)\}/g, "$2")
    .replace(/\\[a-zA-Z]+/g, "X")
    .replace(/[{}^_]/g, "");
  return cleaned.length;
}

/**
 * Computes deterministic, publication-proportioned node dimensions based on
 * the resolved draw.io icon spec and label/sublabel length.
 */
export function computeNodeSize(node: DiagramNode): {
  width: number;
  height: number;
  extraBottomMargin: number;
} {
  const icon = resolveIconForNode(node);

  // Icons with labels placed underneath preserve their crisp icon aspect ratio
  if (icon.labelBelow) {
    const labelLen = estimateVisibleTextLength(node.label);
    const subLen = node.sublabel ? estimateVisibleTextLength(node.sublabel) : 0;
    const lines = Math.ceil(Math.max(labelLen, subLen) / 18) + (node.sublabel ? 1 : 0);
    return {
      width: node.width ?? icon.defaultWidth,
      height: node.height ?? icon.defaultHeight,
      extraBottomMargin: Math.max(26, lines * 15 + 10),
    };
  }

  const labelLen = estimateVisibleTextLength(node.label);
  const subLen = node.sublabel ? estimateVisibleTextLength(node.sublabel) : 0;
  const maxLen = Math.max(labelLen, subLen);

  // Target width between icon default and comfortable IEEE box width
  const desiredWidth = Math.min(
    210,
    Math.max(icon.defaultWidth, Math.ceil(maxLen * 7.2) + 28)
  );
  const charsPerLine = Math.max(12, Math.floor((desiredWidth - 22) / 6.8));
  const labelLines = Math.max(1, Math.ceil(labelLen / charsPerLine));
  const subLines = node.sublabel ? Math.max(1, Math.ceil(subLen / (charsPerLine + 2))) : 0;
  const totalLines = labelLines + subLines;

  const desiredHeight = Math.max(
    icon.defaultHeight,
    totalLines * 17 + 22 + (node.sublabel ? 4 : 0)
  );

  return {
    width: node.width ?? desiredWidth,
    height: node.height ?? desiredHeight,
    extraBottomMargin: 0,
  };
}

/**
 * Runs ELK.js layered orthogonal layout on the DiagramIR, preserving compound
 * groups (subsystems) and producing clean coordinates and orthogonal waypoints.
 */
export async function computeLayout(ir: DiagramIR): Promise<LayoutResult> {
  const direction = ir.direction === "DOWN" ? "DOWN" : "RIGHT";
  const isSingleCol = ir.columnMode === "single-column";

  const nodeSpacing = isSingleCol ? 32 : 42;
  const layerSpacing = isSingleCol ? 48 : 64;

  // Build lookup of valid groups and nodes
  const groupIds = new Set(ir.groups.map((g) => g.id));
  const nodeIds = new Set(ir.nodes.map((n) => n.id));

  // Track icon extra bottom margins so labelBelow icons don't overlap edges/nodes
  const nodeSizes = new Map<string, { width: number; height: number; extraBottomMargin: number }>();
  for (const node of ir.nodes) {
    nodeSizes.set(node.id, computeNodeSize(node));
  }

  // Create ELK group nodes
  const elkGroups = new Map<string, ElkNode>();
  for (const g of ir.groups) {
    elkGroups.set(g.id, {
      id: g.id,
      children: [],
      layoutOptions: {
        "elk.padding": "[top=36,left=20,bottom=22,right=20]",
        "elk.spacing.nodeNode": String(nodeSpacing),
        "elk.layered.spacing.nodeNodeBetweenLayers": String(layerSpacing - 10),
        "elk.direction": direction,
      },
    });
  }

  const rootChildren: ElkNode[] = [];

  // Nest groups inside parent groups or root
  for (const g of ir.groups) {
    const elkGroup = elkGroups.get(g.id)!;
    if (g.parentId && elkGroups.has(g.parentId) && g.parentId !== g.id) {
      elkGroups.get(g.parentId)!.children!.push(elkGroup);
    } else {
      rootChildren.push(elkGroup);
    }
  }

  // Place diagram nodes into their parent group or root
  for (const n of ir.nodes) {
    const size = nodeSizes.get(n.id)!;
    // Reserve space below icon for its caption inside ELK's layout box
    const elkHeight = size.height + size.extraBottomMargin;
    const elkNode: ElkNode = {
      id: n.id,
      width: size.width,
      height: elkHeight,
    };
    if (n.groupId && elkGroups.has(n.groupId)) {
      elkGroups.get(n.groupId)!.children!.push(elkNode);
    } else {
      rootChildren.push(elkNode);
    }
  }

  // Filter valid edges (both endpoints must exist as nodes or groups)
  const validEndpoints = new Set([...nodeIds, ...groupIds]);
  const elkEdges: ElkExtendedEdge[] = [];
  for (const e of ir.edges) {
    if (!validEndpoints.has(e.source) || !validEndpoints.has(e.target) || e.source === e.target) {
      continue;
    }
    // Keep edge label reservations compact so ELK doesn't inflate horizontal width
    const edgeLabels = e.label
      ? [
          {
            text: e.label,
            width: Math.min(68, Math.max(24, estimateVisibleTextLength(e.label) * 3.5)),
            height: 14,
          },
        ]
      : undefined;

    elkEdges.push({
      id: e.id,
      sources: [e.source],
      targets: [e.target],
      labels: edgeLabels,
    });
  }

  const rootGraph: ElkNode = {
    id: "root",
    layoutOptions: {
      "elk.algorithm": "layered",
      "elk.direction": direction,
      "elk.hierarchyHandling": "INCLUDE_CHILDREN",
      "elk.edgeRouting": "ORTHOGONAL",
      "elk.spacing.nodeNode": String(nodeSpacing),
      "elk.layered.spacing.nodeNodeBetweenLayers": String(layerSpacing),
      "elk.layered.spacing.edgeNodeBetweenLayers": "18",
      "elk.spacing.edgeNode": "18",
      "elk.spacing.edgeEdge": "14",
      "elk.layered.nodePlacement.strategy": "BRANDES_KOEPF",
      "elk.layered.compaction.postCompaction.strategy": "EDGE_LENGTH",
      "elk.layered.crossingMinimization.strategy": "LAYER_SWEEP",
      "elk.layered.mergeEdges": "false",
      "elk.padding": "[top=20,left=20,bottom=20,right=20]",
    },
    children: rootChildren,
    edges: elkEdges,
  };

  const laidOut = await elk.layout(rootGraph);

  const groups = new Map<string, PositionedBox>();
  const nodes = new Map<string, PositionedBox>();
  // Absolute coordinates for waypoint translation
  const absOffsets = new Map<string, LayoutPoint>();
  absOffsets.set("root", { x: 0, y: 0 });

  function walk(parent: ElkNode, parentAbsX: number, parentAbsY: number, parentId?: string) {
    for (const child of parent.children ?? []) {
      const relX = Math.round(child.x ?? 0);
      const relY = Math.round(child.y ?? 0);
      const absX = parentAbsX + relX;
      const absY = parentAbsY + relY;
      absOffsets.set(child.id, { x: absX, y: absY });

      if (groupIds.has(child.id)) {
        groups.set(child.id, {
          id: child.id,
          x: relX,
          y: relY,
          width: Math.round(child.width ?? 160),
          height: Math.round(child.height ?? 100),
          parentId,
        });
        walk(child, absX, absY, child.id);
      } else if (nodeIds.has(child.id)) {
        const origSize = nodeSizes.get(child.id)!;
        nodes.set(child.id, {
          id: child.id,
          x: relX,
          y: relY,
          // Restore actual icon height (excluding caption padding) so draw.io draws the icon crisply
          width: Math.round(origSize.width),
          height: Math.round(origSize.height),
          parentId,
        });
      }
    }
  }

  walk(laidOut, 0, 0, undefined);

  // Extract edges & translate any ELK bend points to absolute canvas coordinates
  const edgeMetaById = new Map(ir.edges.map((e) => [e.id, e]));
  const positionedEdges: PositionedEdge[] = [];

  function collectEdges(container: ElkNode, containerId: string) {
    const offset = absOffsets.get(containerId) ?? { x: 0, y: 0 };
    for (const edge of container.edges ?? []) {
      const meta = edgeMetaById.get(edge.id);
      if (!meta) continue;

      const waypoints: LayoutPoint[] = [];
      const sections = (edge as ElkExtendedEdge & {
        sections?: Array<{
          startPoint: LayoutPoint;
          endPoint: LayoutPoint;
          bendPoints?: LayoutPoint[];
        }>;
      }).sections;

      if (sections && sections.length > 0) {
        const sec = sections[0];
        if (sec.bendPoints) {
          for (const bp of sec.bendPoints) {
            waypoints.push({
              x: Math.round(offset.x + bp.x),
              y: Math.round(offset.y + bp.y),
            });
          }
        }
      }

      positionedEdges.push({
        id: meta.id,
        source: meta.source,
        target: meta.target,
        label: meta.label,
        kind: meta.kind,
        waypoints,
      });
    }

    for (const child of container.children ?? []) {
      collectEdges(child, child.id);
    }
  }

  collectEdges(laidOut, "root");

  return {
    width: Math.round(laidOut.width ?? 800),
    height: Math.round(laidOut.height ?? 450),
    groups,
    nodes,
    edges: positionedEdges,
  };
}
