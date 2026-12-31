import type { PublishPreflightConflict } from "./orgStructureVersionTypes";
import { presentOrgStructureConflict, type VersionConflictEditability } from "./orgStructureVersionConflictUx";

export type PreflightListEntry = {
  conflict: PublishPreflightConflict;
  severity: "critical" | "warning";
};

export function mergePreflightConflictEntries(
  critical: PublishPreflightConflict[],
  warnings: PublishPreflightConflict[],
): PreflightListEntry[] {
  return [
    ...critical.map((conflict) => ({ conflict, severity: "critical" as const })),
    ...warnings.map((conflict) => ({ conflict, severity: "warning" as const })),
  ];
}

export function conflictSearchText(
  conflict: PublishPreflightConflict,
  editability: VersionConflictEditability,
): string {
  let view;
  try {
    view = presentOrgStructureConflict(conflict, editability);
  } catch {
    return [conflict.kind, conflict.message].filter(Boolean).join(" ").toLowerCase();
  }
  return [
    conflict.kind,
    view.title,
    view.whatHappened,
    conflict.message,
    conflict.employeeName,
    conflict.positionTitle,
    conflict.jobTitle,
    conflict.departmentName,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

export function filterConflictsBySearch(
  items: PublishPreflightConflict[],
  query: string,
  editability: VersionConflictEditability,
): PublishPreflightConflict[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return items;
  }
  return items.filter((c) => conflictSearchText(c, editability).includes(q));
}

export type ConflictKindGroup = {
  kind: string;
  label: string;
  items: PublishPreflightConflict[];
};

export function groupConflictsByKind(
  items: PublishPreflightConflict[],
  editability: VersionConflictEditability,
): ConflictKindGroup[] {
  const map = new Map<string, PublishPreflightConflict[]>();
  for (const item of items) {
    const list = map.get(item.kind) ?? [];
    list.push(item);
    map.set(item.kind, list);
  }
  return Array.from(map.entries()).map(([kind, groupItems]) => {
    let label = kind;
    try {
      label = presentOrgStructureConflict(groupItems[0]!, editability).title;
    } catch {
      label = groupItems[0]?.message?.slice(0, 48) || kind;
    }
    return { kind, label, items: groupItems };
  });
}

export function uniqueConflictKinds(entries: PreflightListEntry[]): string[] {
  const kinds = new Set<string>();
  for (const entry of entries) {
    kinds.add(entry.conflict.kind);
  }
  return Array.from(kinds);
}