import type { OrgStructureVersionContent } from "./orgStructureVersionTypes";

export type SnapshotDepartmentUnitRole =
  | "OPERATIONAL"
  | "SUPPORT"
  | "REVENUE_CENTER";

function snapshotDepartmentUnitRole(
  value: string | null | undefined,
): SnapshotDepartmentUnitRole | null {
  if (
    value === "OPERATIONAL" ||
    value === "SUPPORT" ||
    value === "REVENUE_CENTER"
  ) {
    return value;
  }
  return null;
}

export function mapSnapshotDepartmentsToLiveList(
  content: OrgStructureVersionContent,
): Array<{
  id: string;
  name: string;
  code: string | null;
  description: string | null;
  mission: string | null;
  process: string | null;
  supplementaryDescription: string | null;
  status: "ACTIVE" | "INACTIVE";
  parent: { id: string; name: string } | null;
  organizationalLevel: { id: string; name: string; rank: number } | null;
  managerPosition: { id: string; title: string; positionCode?: string } | null;
  managerPositionId?: string | null;
  organizationalLevelId?: string | null;
  isSalesUnit?: boolean;
  unitRole?: SnapshotDepartmentUnitRole | null;
  resolvedManager?: {
    managerEmployee: null;
    ambiguous: boolean;
    status: string;
  };
}> {
  const deptById = new Map(content.departments.map((row) => [row.entityId, row]));
  const posById = new Map(content.positions.map((row) => [row.entityId, row]));

  return content.departments.map((row) => {
    const parent =
      row.parentEntityId && deptById.has(row.parentEntityId)
        ? { id: row.parentEntityId, name: deptById.get(row.parentEntityId)!.name }
        : null;
    const level = row.organizationalLevelEntityId
      ? {
          id: row.organizationalLevelEntityId,
          name: row.orgLevelName ?? "—",
          rank: row.orgLevelRank ?? 0,
        }
      : null;
    const mgrPos = row.managerPositionEntityId
      ? posById.get(row.managerPositionEntityId)
      : null;
    return {
      id: row.entityId,
      name: row.name,
      code: row.code,
      description: row.description ?? null,
      mission: row.mission ?? null,
      process: row.process ?? null,
      supplementaryDescription: row.supplementaryDescription ?? null,
      status: row.status === "INACTIVE" ? "INACTIVE" : "ACTIVE",
      parent,
      organizationalLevel: level,
      managerPosition: mgrPos
        ? { id: mgrPos.entityId, title: mgrPos.title, positionCode: mgrPos.positionCode }
        : null,
      managerPositionId: row.managerPositionEntityId,
      organizationalLevelId: row.organizationalLevelEntityId ?? null,
      isSalesUnit: row.isSalesUnit,
      unitRole: snapshotDepartmentUnitRole(row.unitRole),
      resolvedManager: {
        managerEmployee: null,
        ambiguous: false,
        status: "SNAPSHOT",
      },
    };
  });
}

export function mapSnapshotOrgLevelsToLive(
  content: OrgStructureVersionContent,
): { id: string; name: string; rank: number }[] {
  return content.orgLevels.map((row) => ({
    id: row.entityId,
    name: row.name,
    rank: row.rank,
  }));
}

export function mapSnapshotPositionsToLiveRecords(
  content: OrgStructureVersionContent,
): Array<{
  id: string;
  companyId: string;
  title: string;
  purpose: string | null;
  description: string | null;
  positionType: string | null;
  managementLevel: string | null;
  capacity: number;
  isManagerial: boolean;
  status: "ACTIVE" | "INACTIVE";
  positionCode: string;
  departmentId: string | null;
  department: { id: string; name: string; code: string | null } | null;
}> {
  const deptById = new Map(content.departments.map((row) => [row.entityId, row]));
  return content.positions.map((row) => {
    const dept = row.departmentEntityId ? deptById.get(row.departmentEntityId) : null;
    return {
      id: row.entityId,
      companyId: content.companyId,
      title: row.title,
      purpose: row.purpose ?? null,
      description: row.description ?? null,
      positionType: (row.positionType as string | null) ?? null,
      managementLevel: (row.managementLevel as string | null) ?? null,
      capacity: row.capacity,
      isManagerial: row.isManagerial,
      status: row.status === "INACTIVE" ? "INACTIVE" : "ACTIVE",
      positionCode: row.positionCode,
      departmentId: row.departmentEntityId,
      department: dept
        ? { id: dept.entityId, name: dept.name, code: dept.code }
        : null,
    };
  });
}

export function mapSnapshotJobsToLiveRecords(content: OrgStructureVersionContent) {
  const jobById = new Map(content.jobs.map((row) => [row.entityId, row]));
  return content.jobs.map((row) => {
    const parent = row.parentJobEntityId
      ? jobById.get(row.parentJobEntityId)
      : null;
    return {
      id: row.entityId,
      companyId: content.companyId,
      title: row.title,
      code: row.code ?? null,
      purpose: row.purpose ?? null,
      supplementaryDescription: row.supplementaryDescription ?? null,
      qualificationConditions: row.qualificationConditions ?? null,
      status: row.status === "INACTIVE" ? "INACTIVE" : "ACTIVE",
      jobFamilyId: row.jobFamilyEntityId ?? null,
      jobLevelId: row.jobLevelEntityId ?? null,
      parentJobId: row.parentJobEntityId ?? null,
      jobFamily: row.jobFamilyEntityId
        ? {
            id: row.jobFamilyEntityId,
            name: row.jobFamilyName ?? "—",
            code: null,
          }
        : null,
      jobLevel: row.jobLevelEntityId
        ? {
            id: row.jobLevelEntityId,
            name: row.jobLevelName ?? "—",
            code: null,
            rank: null,
          }
        : null,
      parentJob: parent
        ? { id: parent.entityId, title: parent.title, code: parent.code ?? null }
        : null,
    };
  });
}