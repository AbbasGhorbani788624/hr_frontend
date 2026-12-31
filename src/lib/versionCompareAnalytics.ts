import type {
  EntityCollectionDiff,
  FieldChange,
  VersionCompareResult,
} from "../components/structure/versions/VersionDiffDisplay";

export type CompareEntityKey =
  | "orgLevels"
  | "departments"
  | "positions"
  | "positionRelations"
  | "jobFamilies"
  | "jobLevels"
  | "jobs"
  | "positionJobLinks"
  | "employeePositionAssignments"
  | "employeeJobAssignments"
  | "positionFacets";

export const COMPARE_ENTITY_SECTIONS: {
  key: CompareEntityKey;
  title: string;
}[] = [
  { key: "orgLevels", title: "رده‌های سازمانی" },
  { key: "departments", title: "واحدهای سازمانی" },
  { key: "positions", title: "پست‌ها" },
  { key: "positionRelations", title: "روابط پست‌ها" },
  { key: "jobFamilies", title: "خانواده‌های شغلی" },
  { key: "jobLevels", title: "سطوح شغلی" },
  { key: "jobs", title: "مشاغل" },
  { key: "positionJobLinks", title: "پیوند پست و شغل" },
  { key: "employeePositionAssignments", title: "انتساب پست کارکنان" },
  { key: "employeeJobAssignments", title: "انتساب شغل کارکنان" },
  { key: "positionFacets", title: "مسئولیت‌ها، اختیارات و شرایط" },
];

export type CompareTotals = {
  added: number;
  removed: number;
  changed: number;
  fieldChanges: number;
};

export type EntityOverviewRow = {
  key: CompareEntityKey;
  title: string;
  added: number;
  removed: number;
  changed: number;
  fieldChanges: number;
  hasDiff: boolean;
};

export type PositionChangeKind = "added" | "removed" | "changed";

export type PositionDisplayItem = {
  kind: PositionChangeKind;
  entityId?: string;
  title: string;
  positionCode: string | null;
  departmentName: string;
  departmentBucket: string;
  label: string;
  fieldChanges: FieldChange[];
  movedUnit: boolean;
};

export type PositionDepartmentGroup = {
  departmentName: string;
  added: number;
  removed: number;
  changed: number;
  items: PositionDisplayItem[];
};

const countFieldChanges = (diff: EntityCollectionDiff) =>
  diff.changed.reduce((acc, row) => acc + row.fieldChanges.length, 0);

const facetTotals = (diff: VersionCompareResult) => {
  let added = 0;
  let removed = 0;
  let fieldChanges = 0;
  for (const pos of diff.positionFacets?.byPosition ?? []) {
    for (const block of [pos.responsibility, pos.authority, pos.condition]) {
      if (!block) {
        continue;
      }
      added += block.added?.length ?? 0;
      removed += block.removed?.length ?? 0;
      fieldChanges += block.fieldChanges?.length ?? 0;
    }
  }
  return { added, removed, changed: 0, fieldChanges };
};

export function computeCompareTotals(diff: VersionCompareResult): CompareTotals {
  const collections: EntityCollectionDiff[] = [
    diff.orgLevels,
    diff.departments,
    diff.positions,
    diff.positionRelations,
    diff.jobFamilies,
    diff.jobLevels,
    diff.jobs,
    diff.positionJobLinks,
    diff.employeePositionAssignments ?? emptyDiff(),
    diff.employeeJobAssignments ?? emptyDiff(),
  ];

  const base = collections.reduce(
    (acc, block) => ({
      added: acc.added + block.summary.added,
      removed: acc.removed + block.summary.removed,
      changed: acc.changed + block.summary.changed,
      fieldChanges: acc.fieldChanges + countFieldChanges(block),
    }),
    { added: 0, removed: 0, changed: 0, fieldChanges: 0 },
  );

  const facets = facetTotals(diff);
  return {
    added: base.added + facets.added,
    removed: base.removed + facets.removed,
    changed: base.changed + facets.changed,
    fieldChanges: base.fieldChanges + facets.fieldChanges,
  };
}

export function buildEntityOverview(diff: VersionCompareResult): EntityOverviewRow[] {
  return COMPARE_ENTITY_SECTIONS.map(({ key, title }) => {
    if (key === "positionFacets") {
      const f = facetTotals(diff);
      const hasDiff = f.added + f.removed + f.fieldChanges > 0;
      return {
        key,
        title,
        added: f.added,
        removed: f.removed,
        changed: f.changed,
        fieldChanges: f.fieldChanges,
        hasDiff,
      };
    }
    const block =
      key === "employeePositionAssignments" || key === "employeeJobAssignments"
        ? (diff[key] ?? emptyDiff())
        : diff[key];
    const fieldChanges = countFieldChanges(block);
    const { added, removed, changed } = block.summary;
    return {
      key,
      title,
      added,
      removed,
      changed,
      fieldChanges,
      hasDiff: added + removed + changed + fieldChanges > 0,
    };
  });
}

export function tallyPositionFieldChanges(positions: EntityCollectionDiff): Map<string, number> {
  const counts = new Map<string, number>();
  for (const row of positions.changed) {
    for (const fc of row.fieldChanges) {
      const key = fc.fieldLabel || "سایر";
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  return counts;
}

const emptyDiff = (): EntityCollectionDiff => ({
  added: [],
  removed: [],
  changed: [],
  summary: { added: 0, removed: 0, changed: 0 },
});

export function parsePositionTitleFromLabel(label: string): { title: string; departmentName: string | null } {
  const sep = " — ";
  const idx = label.lastIndexOf(sep);
  if (idx === -1) {
    return { title: label.trim(), departmentName: null };
  }
  return {
    title: label.slice(0, idx).trim(),
    departmentName: label.slice(idx + sep.length).trim() || null,
  };
}

function resolveDepartmentBucket(
  item: {
    label: string;
    fieldChanges: FieldChange[];
  },
  kind: PositionChangeKind,
): { departmentName: string; movedUnit: boolean } {
  const deptField = item.fieldChanges.find(
    (fc) => (fc as FieldChange & { field?: string }).field === "departmentEntityId",
  );
  if (deptField) {
    const after = deptField.after != null && deptField.after !== "" ? String(deptField.after) : null;
    const before =
      deptField.before != null && deptField.before !== "" ? String(deptField.before) : null;
    if (kind === "removed") {
      return { departmentName: before ?? "واحد حذف‌شده از نسخه جدیدتر", movedUnit: false };
    }
    return {
      departmentName: after ?? before ?? "واحد نامشخص",
      movedUnit: Boolean(before && after && before !== after),
    };
  }
  if (kind === "removed") {
    const parsed = parsePositionTitleFromLabel(item.label);
    return {
      departmentName: parsed.departmentName ?? "واحد حذف‌شده از نسخه جدیدتر",
      movedUnit: false,
    };
  }
  const parsed = parsePositionTitleFromLabel(item.label);
  return {
    departmentName: parsed.departmentName ?? "واحد نامشخص",
    movedUnit: false,
  };
}

function extractPositionCode(fieldChanges: FieldChange[]): string | null {
  const codeChange = fieldChanges.find((fc) => fc.fieldLabel === "کد پست");
  if (codeChange && codeChange.after != null && codeChange.after !== "") {
    return String(codeChange.after);
  }
  return null;
}

export function buildPositionDisplayItems(positions: EntityCollectionDiff): PositionDisplayItem[] {
  const items: PositionDisplayItem[] = [];

  for (const row of positions.added) {
    const parsed = parsePositionTitleFromLabel(row.label);
    const entityId = (row as { entityId?: string }).entityId;
    items.push({
      kind: "added",
      entityId,
      title: parsed.title,
      positionCode: null,
      departmentName: parsed.departmentName ?? "واحد نامشخص",
      departmentBucket: parsed.departmentName ?? "واحد نامشخص",
      label: row.label,
      fieldChanges: [],
      movedUnit: false,
    });
  }

  for (const row of positions.removed) {
    const { departmentName, movedUnit } = resolveDepartmentBucket(
      { label: row.label, fieldChanges: [] },
      "removed",
    );
    const parsed = parsePositionTitleFromLabel(row.label);
    items.push({
      kind: "removed",
      entityId: (row as { entityId?: string }).entityId,
      title: parsed.title,
      positionCode: null,
      departmentName,
      departmentBucket: departmentName,
      label: row.label,
      fieldChanges: [],
      movedUnit,
    });
  }

  for (const row of positions.changed) {
    const { departmentName, movedUnit } = resolveDepartmentBucket(row, "changed");
    const parsed = parsePositionTitleFromLabel(row.label);
    items.push({
      kind: "changed",
      entityId: (row as { entityId?: string }).entityId,
      title: parsed.title,
      positionCode: extractPositionCode(row.fieldChanges),
      departmentName,
      departmentBucket: departmentName,
      label: row.label,
      fieldChanges: row.fieldChanges,
      movedUnit,
    });
  }

  return items;
}

export function groupPositionsByDepartment(items: PositionDisplayItem[]): PositionDepartmentGroup[] {
  const map = new Map<string, PositionDepartmentGroup>();
  for (const item of items) {
    const bucket = item.departmentBucket || "واحد نامشخص";
    const group = map.get(bucket) ?? {
      departmentName: bucket,
      added: 0,
      removed: 0,
      changed: 0,
      items: [],
    };
    group.items.push(item);
    if (item.kind === "added") {
      group.added += 1;
    } else if (item.kind === "removed") {
      group.removed += 1;
    } else {
      group.changed += 1;
    }
    map.set(bucket, group);
  }
  return [...map.values()].sort((a, b) => a.departmentName.localeCompare(b.departmentName, "fa"));
}

export type PositionFilterState = {
  query: string;
  changeKind: "all" | PositionChangeKind;
  fieldLabels: Set<string>;
};

export function filterPositionItems(
  items: PositionDisplayItem[],
  state: PositionFilterState,
): PositionDisplayItem[] {
  const q = state.query.trim().toLowerCase();
  return items.filter((item) => {
    if (state.changeKind !== "all" && item.kind !== state.changeKind) {
      return false;
    }
    if (state.fieldLabels.size > 0 && item.kind === "changed") {
      const labels = new Set(item.fieldChanges.map((fc) => fc.fieldLabel));
      let match = false;
      for (const wanted of state.fieldLabels) {
        if (labels.has(wanted)) {
          match = true;
          break;
        }
      }
      if (!match) {
        return false;
      }
    }
    if (!q) {
      return true;
    }
    const haystack = [
      item.title,
      item.positionCode ?? "",
      item.departmentName,
      item.label,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function sectionWithMostChanges(rows: EntityOverviewRow[]): CompareEntityKey | null {
  let best: CompareEntityKey | null = null;
  let bestScore = 0;
  for (const row of rows) {
    const score = row.added + row.removed + row.changed + row.fieldChanges;
    if (score > bestScore) {
      bestScore = score;
      best = row.key;
    }
  }
  return best;
}