import {
  orientCompareDiff,
  type EntityCollectionDiff,
  type VersionCompareResult,
} from "../components/structure/versions/VersionDiffDisplay";
import { toFarsiNumber } from "../utils/TofarsiNumber";

type FacetKey = keyof Pick<
  VersionCompareResult,
  | "departments"
  | "positions"
  | "jobs"
  | "orgLevels"
  | "positionRelations"
  | "jobFamilies"
  | "jobLevels"
  | "positionJobLinks"
  | "employeePositionAssignments"
  | "employeeJobAssignments"
>;

const WORKFLOW_FACETS: { key: FacetKey; label: string; one: string; many: string }[] = [
  { key: "departments", label: "واحد", one: "واحد", many: "واحد" },
  { key: "positions", label: "پست", one: "پست", many: "پست" },
  { key: "jobs", label: "شغل", one: "شغل", many: "شغل" },
  { key: "orgLevels", label: "رده سازمانی", one: "رده", many: "رده" },
  { key: "positionRelations", label: "رابطه پست", one: "رابطه", many: "رابطه" },
  { key: "jobFamilies", label: "خانواده شغل", one: "خانواده", many: "خانواده" },
  { key: "jobLevels", label: "سطح شغل", one: "سطح", many: "سطح" },
  { key: "positionJobLinks", label: "پیوند پست–شغل", one: "پیوند", many: "پیوند" },
  {
    key: "employeePositionAssignments",
    label: "انتساب پست",
    one: "انتساب پست",
    many: "انتساب پست",
  },
  {
    key: "employeeJobAssignments",
    label: "انتساب شغل",
    one: "انتساب شغل",
    many: "انتساب شغل",
  },
];

function unitWord(count: number, one: string, many: string): string {
  return count === 1 ? one : many;
}

function summarizeCollection(
  entityLabel: string,
  one: string,
  many: string,
  collection: EntityCollectionDiff,
): string | null {
  const { added, removed, changed } = collection.summary;
  if (added + removed + changed === 0) {
    return null;
  }
  const parts: string[] = [];
  if (added > 0) {
    parts.push(
      `${toFarsiNumber(String(added))} ${unitWord(added, one, many)} ${entityLabel} اضافه شده`,
    );
  }
  if (removed > 0) {
    parts.push(
      `${toFarsiNumber(String(removed))} ${unitWord(removed, one, many)} ${entityLabel} حذف شده`,
    );
  }
  if (changed > 0) {
    parts.push(
      `${toFarsiNumber(String(changed))} ${unitWord(changed, one, many)} ${entityLabel} تغییر کرده`,
    );
  }
  return parts.join("؛ ");
}

export function summarizeVersionCompareForWorkflow(raw: VersionCompareResult): {
  lines: string[];
  hasChanges: boolean;
  oriented: VersionCompareResult;
} {
  const oriented = orientCompareDiff(raw);
  const lines: string[] = [];

  for (const facet of WORKFLOW_FACETS) {
    const block = oriented[facet.key];
    if (!block || !("summary" in block)) {
      continue;
    }
    const line = summarizeCollection(facet.label, facet.one, facet.many, block);
    if (line) {
      lines.push(line);
    }
  }

  return {
    lines,
    hasChanges: lines.length > 0,
    oriented,
  };
}