import type { OrgStructureVersionContent } from "./orgStructureVersionTypes";
import { effectiveVersionPositionJobLinks } from "./deriveVersionPositionJobLinks";

export function mapVersionContentToFlowInput(content: OrgStructureVersionContent) {
  const deptById = new Map(
    content.departments.map((d) => [d.entityId, d]),
  );

  const departments = content.departments.map((d) => ({
    id: d.entityId,
    name: d.name,
    code: d.code,
    parent: d.parentEntityId
      ? {
          id: d.parentEntityId,
          name: deptById.get(d.parentEntityId)?.name ?? "واحد والد",
        }
      : null,
    organizationalLevel: d.orgLevelName ? { name: d.orgLevelName } : null,
    managerPosition: null,
    resolvedManager: {
      managerEmployee: null,
      status: "SNAPSHOT",
      ambiguous: false,
    },
  }));

  const positions = content.positions.map((p) => ({
    id: p.entityId,
    title: p.title,
    positionCode: p.positionCode,
    department: p.departmentEntityId
      ? {
          id: p.departmentEntityId,
          name: p.departmentName ?? "—",
        }
      : null,
    occupants: [] as { employeeId: string; name: string; workDepartmentName: string | null }[],
    occupantCount: 0,
    childPositionCount: 0,
  }));

  const positionRelations = content.positionRelations.map((r) => ({
    parentPositionId: r.parentPositionEntityId,
    childPositionId: r.childPositionEntityId,
  }));

  const jobs = content.jobs.map((j) => ({
    id: j.entityId,
    title: j.title,
  }));

  const positionJobLinks = effectiveVersionPositionJobLinks(content).map((l) => ({
    positionId: l.positionEntityId,
    jobId: l.jobEntityId,
    validFrom: l.validFrom,
    validTo: l.validTo,
    employeeCount: l.employeeCountAtCapture,
  }));

  return {
    departments,
    positions,
    positionRelations,
    jobs,
    positionJobLinks,
  };
}