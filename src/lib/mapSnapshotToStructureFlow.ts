import type { OrgStructureVersionContent } from "./orgStructureVersionTypes";
import { effectiveVersionPositionJobLinks } from "./deriveVersionPositionJobLinks";
import { mapVersionContentToFlowInput } from "./mapVersionContentToFlow";

const toDay = (value: string) => value.slice(0, 10);

const isPrimaryActivePosition = (
  row: NonNullable<OrgStructureVersionContent["employeePositionAssignments"]>[number],
  asOf: string,
) => {
  if (!row.isPrimary || row.status !== "ACTIVE") {
    return false;
  }
  if (toDay(row.startDate) > asOf) {
    return false;
  }
  if (row.endDate && toDay(row.endDate) <= asOf) {
    return false;
  }
  return true;
};

const isPrimaryActiveJob = (
  row: NonNullable<OrgStructureVersionContent["employeeJobAssignments"]>[number],
  asOf: string,
) => {
  if (!row.isPrimary || row.status !== "ACTIVE") {
    return false;
  }
  if (toDay(row.startDate) > asOf) {
    return false;
  }
  if (row.endDate && toDay(row.endDate) <= asOf) {
    return false;
  }
  return true;
};

/** Map snapshot content to `buildCompanyStructureFlow` input (with occupants from assignments). */
export function mapSnapshotToStructureFlowInput(content: OrgStructureVersionContent) {
  const asOf = toDay(content.captureAsOfDate);
  const base = mapVersionContentToFlowInput(content);
  const deptById = new Map(content.departments.map((row) => [row.entityId, row.name]));

  const occupantsByPosition = new Map<
    string,
    { employeeId: string; name: string; workDepartmentName: string | null }[]
  >();

  const primaryJobByEmployee = new Map<string, string>();
  for (const row of content.employeeJobAssignments ?? []) {
    if (!isPrimaryActiveJob(row, asOf)) {
      continue;
    }
    if (!primaryJobByEmployee.has(row.employeeId)) {
      primaryJobByEmployee.set(row.employeeId, row.jobEntityId);
    }
  }

  for (const row of content.employeePositionAssignments ?? []) {
    if (!isPrimaryActivePosition(row, asOf)) {
      continue;
    }
    const list = occupantsByPosition.get(row.positionEntityId) ?? [];
    list.push({
      employeeId: row.employeeId,
      name: row.employeeDisplayName,
      workDepartmentName: row.workDepartmentEntityId
        ? deptById.get(row.workDepartmentEntityId) ?? null
        : null,
    });
    occupantsByPosition.set(row.positionEntityId, list);
  }

  const positions = base.positions.map((position) => {
    const occupants = occupantsByPosition.get(position.id) ?? [];
    return {
      ...position,
      occupants,
      occupantCount: occupants.length,
    };
  });

  const positionJobLinks = effectiveVersionPositionJobLinks(content).map((link) => ({
    positionId: link.positionEntityId,
    jobId: link.jobEntityId,
  }));

  const employees = new Map<
    string,
    { id: string; employeeCode: string | null; person: { firstName: string; lastName: string } }
  >();
  const rememberEmployee = (
    employeeId: string,
    displayName: string,
    employeeCode: string | null,
  ) => {
    if (employees.has(employeeId)) {
      return;
    }
    const parts = displayName.trim().split(/\s+/);
    employees.set(employeeId, {
      id: employeeId,
      employeeCode,
      person: {
        firstName: parts[0] ?? displayName,
        lastName: parts.slice(1).join(" "),
      },
    });
  };

  for (const row of content.employeePositionAssignments ?? []) {
    rememberEmployee(row.employeeId, row.employeeDisplayName, row.employeeCode);
  }
  for (const row of content.employeeJobAssignments ?? []) {
    rememberEmployee(row.employeeId, row.employeeDisplayName, row.employeeCode);
  }

  return {
    departments: base.departments,
    positions,
    positionRelations: base.positionRelations,
    jobs: base.jobs,
    positionJobLinks,
    employees: [...employees.values()],
    primaryJobByEmployee,
    asOfDate: asOf,
  };
}