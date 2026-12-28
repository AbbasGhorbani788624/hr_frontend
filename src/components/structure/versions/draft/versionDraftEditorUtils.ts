import type { OrgStructureVersionContent } from "../../../../lib/orgStructureVersionTypes";

export type DraftDepartment = OrgStructureVersionContent["departments"][0];
export type DraftPosition = OrgStructureVersionContent["positions"][0];
export type DraftRelation = OrgStructureVersionContent["positionRelations"][0];

export function collectDepartmentDescendantIds(
  rootId: string,
  departments: DraftDepartment[],
): Set<string> {
  const set = new Set<string>([rootId]);
  const stack = [rootId];
  while (stack.length > 0) {
    const id = stack.pop()!;
    for (const row of departments) {
      if (row.parentEntityId === id && !set.has(row.entityId)) {
        set.add(row.entityId);
        stack.push(row.entityId);
      }
    }
  }
  return set;
}

export function departmentParentOptions(
  departments: DraftDepartment[],
  exceptEntityId: string | null,
): DraftDepartment[] {
  const forbidden =
    exceptEntityId != null
      ? collectDepartmentDescendantIds(exceptEntityId, departments)
      : new Set<string>();
  return departments.filter((d) => !forbidden.has(d.entityId));
}

export function primaryManagerByChild(
  relations: DraftRelation[],
): Map<string, DraftRelation> {
  const map = new Map<string, DraftRelation>();
  for (const rel of relations) {
    if (rel.status !== "ACTIVE" || rel.endDate) {
      continue;
    }
    map.set(rel.childPositionEntityId, rel);
  }
  return map;
}

export function departmentManagerLabel(
  dept: DraftDepartment,
  positions: DraftPosition[],
): string {
  if (!dept.managerPositionEntityId) {
    return "پست مدیر: خالی";
  }
  const pos = positions.find((p) => p.entityId === dept.managerPositionEntityId);
  return pos ? `پست مدیر: ${pos.title}` : "پست مدیر: (نامشخص در Snapshot)";
}