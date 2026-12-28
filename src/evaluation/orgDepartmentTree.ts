import type { EvaluationDepartment } from "./api";

export type DepartmentNode = EvaluationDepartment & { children: DepartmentNode[] };

export function buildDepartmentTree(departments: EvaluationDepartment[]) {
  const nodes = new Map<string, DepartmentNode>();
  departments.forEach((department) =>
    nodes.set(department.id, { ...department, children: [] }),
  );
  const roots: DepartmentNode[] = [];
  nodes.forEach((node) => {
    const parent = node.parentId ? nodes.get(node.parentId) : undefined;
    if (parent) {
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  });
  return roots;
}

export function expandDepartmentIdsWithDescendants(
  departments: EvaluationDepartment[],
  rootIds: string[],
): string[] {
  const ids = new Set<string>();
  for (const rootId of rootIds) {
    for (const subId of getDepartmentSubtreeIds(departments, rootId)) {
      ids.add(subId);
    }
  }
  return [...ids];
}

export function getDepartmentSubtreeIds(
  departments: EvaluationDepartment[],
  rootId: string,
) {
  const ids = new Set([rootId]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const department of departments) {
      if (
        department.parentId &&
        ids.has(department.parentId) &&
        !ids.has(department.id)
      ) {
        ids.add(department.id);
        changed = true;
      }
    }
  }
  return [...ids];
}

export function collectDepartmentIds(nodes: DepartmentNode[]): string[] {
  return nodes.flatMap((node) => [
    node.id,
    ...collectDepartmentIds(node.children),
  ]);
}

export function findDepartmentSubtree(
  roots: DepartmentNode[],
  rootId: string,
): DepartmentNode | null {
  for (const node of roots) {
    if (node.id === rootId) {
      return node;
    }
    const nested = findDepartmentSubtree(node.children, rootId);
    if (nested) {
      return nested;
    }
  }
  return null;
}

export const ORG_SCOPE_SCROLL_CLASS =
  "max-h-[min(22rem,48vh)] overflow-y-auto overscroll-contain rounded-xl border border-border/70 bg-background/40 p-2";

/** مرحلهٔ محدوده در ویزارد دوره — فضای عمودی بیشتر، بدون اسکرول تو‌در‌تو اضافی */
export const ORG_SCOPE_COMPOSE_SCROLL_CLASS =
  "min-h-[min(20rem,40vh)] max-h-[min(36rem,calc(100vh-12rem))] overflow-y-auto overscroll-contain";

export function findDepartmentAncestorPath(
  departments: EvaluationDepartment[],
  targetId: string,
): string[] | null {
  const byId = new Map(departments.map((department) => [department.id, department]));
  const path: string[] = [];
  let current: string | null | undefined = targetId;
  while (current) {
    path.unshift(current);
    const department = byId.get(current);
    current = department?.parentId ?? null;
  }
  return path.length > 0 ? path : null;
}

export function departmentMatchesSearch(
  department: EvaluationDepartment,
  normalizedQuery: string,
): boolean {
  if (!normalizedQuery) {
    return true;
  }
  return department.name.trim().toLowerCase().includes(normalizedQuery);
}

export function filterDepartmentTreeBySearch(
  nodes: DepartmentNode[],
  normalizedQuery: string,
): DepartmentNode[] {
  if (!normalizedQuery) {
    return nodes;
  }
  const walk = (node: DepartmentNode): DepartmentNode | null => {
    const childMatches = node.children
      .map(walk)
      .filter((child): child is DepartmentNode => child !== null);
    const selfMatch = departmentMatchesSearch(node, normalizedQuery);
    if (selfMatch || childMatches.length > 0) {
      return { ...node, children: childMatches };
    }
    return null;
  };
  return nodes
    .map(walk)
    .filter((node): node is DepartmentNode => node !== null);
}