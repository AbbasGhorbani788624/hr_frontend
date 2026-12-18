import type { Edge } from "@xyflow/react";
import type { OrgPlacementData } from "../orgPlacementTypes";
import type { OrgFlowNode } from "./orgPlacementFlowTypes";

const Y_STEP = 100;
const X_STEP = 260;

function siblingOffset(index: number) {
  const side = index % 2 === 0 ? -1 : 1;
  return side * (Math.floor(index / 2) + 1);
}

export function buildDepartmentFlow(
  data: OrgPlacementData,
  collapsed: Set<string>,
): { nodes: OrgFlowNode[]; edges: Edge[] } {
  const department = data.department;
  if (!department) {
    return { nodes: [], edges: [] };
  }

  const nodes: OrgFlowNode[] = [];
  const edges: Edge[] = [];
  const pathRootToCurrent = department.pathToRoot.slice().reverse();
  let prevSpineId: string | null = null;
  let spineY = 0;
  let currentSpineId: string | null = null;

  for (const dept of pathRootToCurrent) {
    const id = `dept-${dept.id}`;
    const isCurrent = dept.id === department.currentDepartmentId;
    nodes.push({
      id,
      type: "orgCard",
      position: { x: 0, y: spineY },
      data: {
        kind: "department",
        title: dept.name,
        subtitle: dept.organizationalLevelTitle ?? dept.code ?? undefined,
        badge: isCurrent ? "واحد شما" : "مسیر تا ریشه",
        isFocal: isCurrent,
        departmentId: dept.id,
        collapsible: isCurrent && department.childDepartments.length > 0,
        collapsed: isCurrent && collapsed.has(`dept-children-${dept.id}`),
        childCount: department.childDepartments.length,
      },
    });
    if (prevSpineId) {
      edges.push({
        id: `${prevSpineId}-${id}`,
        source: prevSpineId,
        target: id,
        type: "smoothstep",
      });
    }
    prevSpineId = id;
    currentSpineId = id;
    spineY += Y_STEP;
  }

  const parentId =
    pathRootToCurrent.length > 1
      ? pathRootToCurrent[pathRootToCurrent.length - 2]?.id
      : null;

  if (parentId && department.siblingDepartments.length > 0) {
    const siblings = department.siblingDepartments;
    siblings.forEach((sib, index) => {
      const id = `sib-${sib.id}`;
      nodes.push({
        id,
        type: "orgCard",
        position: {
          x: siblingOffset(index) * X_STEP,
          y: spineY - Y_STEP,
        },
        data: {
          kind: "department",
          title: sib.name,
          subtitle: sib.organizationalLevelTitle ?? "هم‌سطح",
          badge: "هم‌سطح",
          departmentId: sib.id,
        },
      });
      edges.push({
        id: `parent-${parentId}-${id}`,
        source: `dept-${parentId}`,
        target: id,
        type: "smoothstep",
        style: { strokeDasharray: "4 3" },
      });
    });
  }

  const currentId = department.currentDepartmentId;
  const childrenCollapsed = collapsed.has(`dept-children-${currentId}`);
  if (currentSpineId && !childrenCollapsed && department.childDepartments.length > 0) {
    const children = department.childDepartments;
    const width = (children.length - 1) * X_STEP;
    children.forEach((child, index) => {
      const id = `child-${child.id}`;
      nodes.push({
        id,
        type: "orgCard",
        position: {
          x: -width / 2 + index * X_STEP,
          y: spineY,
        },
        data: {
          kind: "department",
          title: child.name,
          subtitle: child.organizationalLevelTitle ?? "زیرواحد",
          badge: "زیرواحد",
          departmentId: child.id,
        },
      });
      edges.push({
        id: `${currentSpineId}-${id}`,
        source: currentSpineId,
        target: id,
        type: "smoothstep",
      });
    });
  }

  return { nodes, edges };
}

export function departmentChildrenCollapseId(departmentId: string) {
  return `dept-children-${departmentId}`;
}