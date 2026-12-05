import type { Edge } from "@xyflow/react";
import type {
  OrgPlacementData,
  OrgPlacementSubordinateNode,
} from "../orgPlacementTypes";
import type { OrgFlowNode } from "./orgPlacementFlowTypes";
import { occupantLabel } from "./orgPlacementLabels";

const Y_STEP = 110;
const X_STEP = 200;

export function buildReportingFlow(
  data: OrgPlacementData,
  collapsed: Set<string>,
): { nodes: OrgFlowNode[]; edges: Edge[] } {
  const nodes: OrgFlowNode[] = [];
  const edges: Edge[] = [];
  const seenPositions = new Set<string>();

  let y = 0;
  let prevId: string | null = null;

  const managersTopToBottom = [...data.managerChain].reverse();

  for (const hop of managersTopToBottom) {
    if (!hop.positionId || seenPositions.has(hop.positionId)) {
      continue;
    }
    seenPositions.add(hop.positionId);
    const id = `mgr-${hop.positionId}`;
    const subtitle = [
      hop.departmentName ? `واحد: ${hop.departmentName}` : null,
      occupantLabel(
        !hop.occupantName?.trim(),
        false,
        hop.occupantName,
      ),
    ]
      .filter(Boolean)
      .join(" · ");

    nodes.push({
      id,
      type: "orgCard",
      position: { x: 0, y },
      data: {
        kind: "manager",
        title: hop.positionTitle ?? "پست بالادستی",
        subtitle,
        badge: hop.isDirectManager ? "مدیر مستقیم" : `سطح ${hop.hop}`,
        positionId: hop.positionId,
        occupantEmployeeId: hop.occupantEmployeeId,
        details: [
          { label: "واحد", value: hop.departmentName ?? "تعریف نشده" },
          { label: "اشغال‌دار", value: subtitle },
        ],
      },
    });
    if (prevId) {
      edges.push({
        id: `${prevId}-${id}`,
        source: prevId,
        target: id,
        type: "smoothstep",
      });
    }
    prevId = id;
    y += Y_STEP;
  }

  const selfId = "self";
  const selfTitle =
    data.org.position?.positionTitle ??
    data.positionJobLink?.positionTitle ??
    "پست من";
  nodes.push({
    id: selfId,
    type: "orgCard",
    position: { x: 0, y },
    data: {
      kind: "person",
      title: data.employee?.name ?? "شما",
      subtitle: selfTitle,
      badge: "شما اینجا هستید",
      isFocal: true,
      positionId: data.myPositionId,
      occupantEmployeeId: data.employee?.id ?? null,
    },
  });
  if (prevId) {
    edges.push({
      id: `${prevId}-${selfId}`,
      source: prevId,
      target: selfId,
      type: "smoothstep",
    });
  } else if (data.managerChain.length === 0) {
    // no managers — self is root of reporting view
  }
  y += Y_STEP;

  if (data.myPositionId) {
    seenPositions.add(data.myPositionId);
  }

  const placeSubordinates = (
    items: OrgPlacementSubordinateNode[],
    parentNodeId: string,
    parentX: number,
    parentY: number,
    depth: number,
  ) => {
    if (items.length === 0) {
      return;
    }
    const width = (items.length - 1) * X_STEP;
    items.forEach((node, index) => {
      if (seenPositions.has(node.positionId)) {
        return;
      }
      seenPositions.add(node.positionId);
      const id = `sub-${node.positionId}`;
      const x = parentX - width / 2 + index * X_STEP;
      const nodeY = parentY + Y_STEP;
      const childCount = countDescendants(node);
      const isCollapsed = collapsed.has(id);

      nodes.push({
        id,
        type: "orgCard",
        position: { x, y: nodeY },
        data: {
          kind: "subordinate",
          title: node.positionTitle ?? "پست",
          subtitle: occupantLabel(
            node.vacant,
            node.ambiguousOccupant,
            node.occupantName,
          ),
          badge:
            node.relation === "DIRECT" ? "زیرمجموعه مستقیم" : "غیرمستقیم",
          positionId: node.positionId,
          occupantEmployeeId: node.occupantEmployeeId,
          collapsible: node.children.length > 0,
          collapsed: isCollapsed,
          childCount,
        },
      });
      edges.push({
        id: `${parentNodeId}-${id}`,
        source: parentNodeId,
        target: id,
        type: "smoothstep",
      });

      if (!isCollapsed && node.children.length > 0) {
        placeSubordinates(node.children, id, x, nodeY, depth + 1);
      }
    });
  };

  placeSubordinates(data.subordinateTree, selfId, 0, y - Y_STEP, 0);

  return { nodes, edges };
}

function countDescendants(node: OrgPlacementSubordinateNode): number {
  return (
    node.children.length +
    node.children.reduce((sum, child) => sum + countDescendants(child), 0)
  );
}

export function subordinateNodeId(positionId: string) {
  return `sub-${positionId}`;
}