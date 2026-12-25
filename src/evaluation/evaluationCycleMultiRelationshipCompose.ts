import type {
  EvaluationAssignment,
  EvaluationAssignmentSource,
  EvaluationRelationship,
} from "./api";
import type { TopDownDepartmentScope } from "./topDownDepartmentScope";

export const ALL_EVALUATION_RELATIONSHIPS: EvaluationRelationship[] = [
  "TOP_DOWN",
  "BOTTOM_UP",
  "PEER",
  "INTERNAL_CUSTOMER",
  "EXTERNAL_CUSTOMER",
];

export type ComposeRow = {
  key: string;
  evaluateeEmployeeId: string;
  evaluateeName: string;
  evaluateeDepartmentName: string | null;
  evaluateePositionTitle: string | null;
  evaluatorEmployeeId: string;
  evaluatorName: string;
  source: EvaluationAssignmentSource;
  warningCode: string | null;
  externalDisplayName: string;
  externalEmail: string;
  externalOrganization: string;
  externalPhone: string;
};

export type TopDownAssignmentMode = "HIERARCHY" | "UNIT_DELEGATED";

export type RelationshipComposeSnapshot = {
  departmentIds: string[];
  topDownDepartmentScopes: TopDownDepartmentScope[];
  employeeIds: string[];
  rows: ComposeRow[];
  bottomUpAllEvaluateUnitManager: boolean;
  topDownAllEvaluatedByUnitManager: boolean;
  topDownAssignmentMode: TopDownAssignmentMode;
  topDownDelegatedEvaluatorEmployeeId: string;
  topDownDelegatedEvaluatorDisplayName: string;
  seedEvaluatorEmployeeId: string;
  externalContact: { displayName: string; email: string };
};

export const emptyRelationshipComposeSnapshot = (): RelationshipComposeSnapshot => ({
  departmentIds: [],
  topDownDepartmentScopes: [],
  employeeIds: [],
  rows: [],
  bottomUpAllEvaluateUnitManager: false,
  topDownAllEvaluatedByUnitManager: false,
  topDownAssignmentMode: "HIERARCHY",
  topDownDelegatedEvaluatorEmployeeId: "",
  topDownDelegatedEvaluatorDisplayName: "",
  seedEvaluatorEmployeeId: "",
  externalContact: { displayName: "", email: "" },
});

export const normalizeEnabledRelationships = (
  raw: EvaluationRelationship[] | null | undefined,
): EvaluationRelationship[] => {
  if (!raw?.length) {
    return ["TOP_DOWN"];
  }
  const seen = new Set<EvaluationRelationship>();
  const out: EvaluationRelationship[] = [];
  for (const item of raw) {
    if (!ALL_EVALUATION_RELATIONSHIPS.includes(item)) {
      continue;
    }
    if (seen.has(item)) {
      continue;
    }
    seen.add(item);
    out.push(item);
  }
  return out.length ? out : ["TOP_DOWN"];
};

export const assignmentsToComposeSnapshots = (
  assignments: EvaluationAssignment[] | undefined,
): Partial<Record<EvaluationRelationship, RelationshipComposeSnapshot>> => {
  const map: Partial<Record<EvaluationRelationship, RelationshipComposeSnapshot>> =
    {};
  if (!assignments?.length) {
    return map;
  }
  for (const assignment of assignments) {
    const rel = assignment.relationship;
    if (!rel || !ALL_EVALUATION_RELATIONSHIPS.includes(rel)) {
      continue;
    }
    if (!map[rel]) {
      map[rel] = emptyRelationshipComposeSnapshot();
    }
    const assignmentSource =
      (assignment.orgSnapshot?.assignmentSource as EvaluationAssignmentSource) ??
      "MANUAL";
    map[rel]!.rows.push({
      key: assignment.id ?? `${rel}-${map[rel]!.rows.length}`,
      evaluateeEmployeeId: assignment.evaluateeEmployeeId,
      evaluateeName:
        assignment.evaluatee?.name ?? assignment.evaluateeEmployeeId.slice(0, 8),
      evaluateeDepartmentName: null,
      evaluateePositionTitle: null,
      evaluatorEmployeeId: assignment.evaluatorEmployeeId ?? "",
      evaluatorName: assignment.evaluatorEmployee?.name ?? "",
      source: assignmentSource,
      warningCode: assignment.evaluatorEmployeeId ? null : "EVALUATOR_REQUIRED",
      externalDisplayName: "",
      externalEmail: "",
      externalOrganization: "",
      externalPhone: "",
    });
    if (
      rel === "TOP_DOWN" &&
      assignmentSource === "UNIT_DELEGATED" &&
      assignment.evaluatorEmployeeId
    ) {
      map[rel]!.topDownAssignmentMode = "UNIT_DELEGATED";
      map[rel]!.topDownDelegatedEvaluatorEmployeeId =
        assignment.evaluatorEmployeeId;
      const name = assignment.evaluatorEmployee?.name?.trim();
      if (name) {
        map[rel]!.topDownDelegatedEvaluatorDisplayName = name;
      }
    }
  }
  return map;
};

export const countValidComposeRows = (
  rows: ComposeRow[],
  relationship: EvaluationRelationship,
) => {
  const duplicateKeys = new Set<string>();
  let valid = 0;
  for (const row of rows) {
    const complete = Boolean(
      row.evaluatorEmployeeId &&
        row.evaluatorEmployeeId !== row.evaluateeEmployeeId,
    );
    const key = `${relationship}:${row.evaluateeEmployeeId}:${row.evaluatorEmployeeId}`;
    if (!complete || duplicateKeys.has(key)) {
      continue;
    }
    duplicateKeys.add(key);
    valid += 1;
  }
  return { valid, incomplete: rows.length - valid };
};