import { api } from "./api";
import type {
  OrgStructurePreflightDatePolicy,
  OrgStructureVersionContent,
} from "./orgStructureVersionTypes";

export type DraftValidationResult = {
  validationPhase: "DRAFT";
  structuralEffectiveFrom: string;
  structuralEffectiveFromSource?: string;
  reportingRelationsPolicy: string;
  effectiveDatePolicy?: OrgStructurePreflightDatePolicy;
  critical: Array<{ kind: string; severity: string; message: string }>;
  warnings: Array<{ kind: string; severity: string; message: string; draftNote?: string }>;
  hasDraftBlockingIssues: boolean;
  activationReadiness: {
    wouldBlockActivation: boolean;
    activationCriticalCount: number;
    activationWarningCount: number;
    activationStructuralEffectiveFrom?: string;
    activationStructuralEffectiveFromSource?: string;
  };
  snapshotSummary: {
    departmentCount: number;
    positionCount: number;
    jobCount: number;
    activePrimaryPositionAssignments: number;
    activePrimaryJobAssignments: number;
  };
};

export async function fetchDraftContent(companyId: string, versionId: string) {
  const res = await api.get<{ success: true; data: OrgStructureVersionContent }>(
    `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(versionId)}/draft/content`,
  );
  return res.data.data;
}

export type DraftVersionMetaPatchResult = {
  id: string;
  title: string;
  description?: string | null;
  versionNumber: number;
  status: string;
};

export async function patchDraftVersionMeta(
  companyId: string,
  versionId: string,
  body: { title?: string; description?: string | null },
) {
  const res = await api.patch<{ success: true; data: DraftVersionMetaPatchResult }>(
    `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(versionId)}/meta`,
    body,
  );
  return res.data.data;
}

export async function deleteProposedOrgStructureVersion(companyId: string, versionId: string) {
  await api.delete(
    `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(versionId)}`,
  );
}

export async function fetchDraftValidation(companyId: string, versionId: string) {
  const res = await api.get<{ success: true; data: DraftValidationResult }>(
    `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(versionId)}/draft/validation`,
  );
  return res.data.data;
}

export async function createDraftDepartment(
  companyId: string,
  versionId: string,
  body: Record<string, unknown>,
) {
  const res = await api.post<{ success: true; data: OrgStructureVersionContent["departments"][0] }>(
    `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(versionId)}/draft/departments`,
    body,
  );
  return res.data.data;
}

export async function updateDraftDepartment(
  companyId: string,
  versionId: string,
  entityId: string,
  body: Record<string, unknown>,
) {
  const res = await api.patch<{ success: true; data: OrgStructureVersionContent["departments"][0] }>(
    `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(versionId)}/draft/departments/${encodeURIComponent(entityId)}`,
    body,
  );
  return res.data.data;
}

export async function reparentDraftDepartment(
  companyId: string,
  versionId: string,
  entityId: string,
  parentEntityId: string | null,
) {
  const res = await api.post<{ success: true; data: OrgStructureVersionContent["departments"][0] }>(
    `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(versionId)}/draft/departments/${encodeURIComponent(entityId)}/reparent`,
    { parentEntityId },
  );
  return res.data.data;
}

export async function deleteDraftDepartment(
  companyId: string,
  versionId: string,
  entityId: string,
) {
  await api.delete(
    `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(versionId)}/draft/departments/${encodeURIComponent(entityId)}`,
  );
}

export async function createDraftPosition(
  companyId: string,
  versionId: string,
  body: Record<string, unknown>,
) {
  const res = await api.post<{ success: true; data: OrgStructureVersionContent["positions"][0] }>(
    `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(versionId)}/draft/positions`,
    body,
  );
  return res.data.data;
}

export async function updateDraftPosition(
  companyId: string,
  versionId: string,
  entityId: string,
  body: Record<string, unknown>,
) {
  const res = await api.patch<{ success: true; data: OrgStructureVersionContent["positions"][0] }>(
    `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(versionId)}/draft/positions/${encodeURIComponent(entityId)}`,
    body,
  );
  return res.data.data;
}

export async function moveDraftPosition(
  companyId: string,
  versionId: string,
  entityId: string,
  departmentEntityId: string | null,
) {
  const res = await api.post<{ success: true; data: OrgStructureVersionContent["positions"][0] }>(
    `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(versionId)}/draft/positions/${encodeURIComponent(entityId)}/move-department`,
    { departmentEntityId },
  );
  return res.data.data;
}

export async function deleteDraftPosition(
  companyId: string,
  versionId: string,
  entityId: string,
) {
  await api.delete(
    `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(versionId)}/draft/positions/${encodeURIComponent(entityId)}`,
  );
}

export async function replaceDraftPositionRelations(
  companyId: string,
  versionId: string,
  relations: OrgStructureVersionContent["positionRelations"],
) {
  const res = await api.put<{
    success: true;
    data: { relationCount: number; positionRelations: OrgStructureVersionContent["positionRelations"] };
  }>(
    `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(versionId)}/draft/position-relations`,
    { relations },
  );
  return res.data.data;
}

export async function createDraftJobFamily(
  companyId: string,
  versionId: string,
  body: Record<string, unknown>,
) {
  const res = await api.post<{ success: true; data: OrgStructureVersionContent["jobFamilies"][0] }>(
    `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(versionId)}/draft/job-families`,
    body,
  );
  return res.data.data;
}

export async function deleteDraftJobFamily(
  companyId: string,
  versionId: string,
  entityId: string,
) {
  await api.delete(
    `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(versionId)}/draft/job-families/${encodeURIComponent(entityId)}`,
  );
}

export async function createDraftJobLevel(
  companyId: string,
  versionId: string,
  body: Record<string, unknown>,
) {
  const res = await api.post<{ success: true; data: OrgStructureVersionContent["jobLevels"][0] }>(
    `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(versionId)}/draft/job-levels`,
    body,
  );
  return res.data.data;
}

export async function deleteDraftJobLevel(
  companyId: string,
  versionId: string,
  entityId: string,
) {
  await api.delete(
    `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(versionId)}/draft/job-levels/${encodeURIComponent(entityId)}`,
  );
}

export async function createDraftJob(
  companyId: string,
  versionId: string,
  body: Record<string, unknown>,
) {
  const res = await api.post<{ success: true; data: OrgStructureVersionContent["jobs"][0] }>(
    `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(versionId)}/draft/jobs`,
    body,
  );
  return res.data.data;
}

export async function deleteDraftJob(companyId: string, versionId: string, entityId: string) {
  await api.delete(
    `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(versionId)}/draft/jobs/${encodeURIComponent(entityId)}`,
  );
}

export type DraftPositionJobLinkResult = OrgStructureVersionContent["positionJobLinks"][0];

export async function upsertDraftPositionJobLink(
  companyId: string,
  versionId: string,
  body: {
    positionEntityId: string;
    jobEntityId: string;
    validFrom?: string;
    validTo?: string | null;
  },
) {
  const res = await api.post<{ success: true; data: DraftPositionJobLinkResult }>(
    `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(versionId)}/draft/position-job-links`,
    body,
  );
  return res.data.data;
}

export async function fetchDraftEmployeeAssignments(
  companyId: string,
  versionId: string,
  employeeId: string,
) {
  const res = await api.get<{
    success: true;
    data: {
      positionAssignments: NonNullable<
        OrgStructureVersionContent["employeePositionAssignments"]
      >;
      jobAssignments: NonNullable<OrgStructureVersionContent["employeeJobAssignments"]>;
    };
  }>(
    `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(versionId)}/draft/employees/${encodeURIComponent(employeeId)}/assignments`,
  );
  return res.data.data;
}

type DraftPositionAssignmentRow = NonNullable<
  OrgStructureVersionContent["employeePositionAssignments"]
>[number];

type DraftJobAssignmentRow = NonNullable<
  OrgStructureVersionContent["employeeJobAssignments"]
>[number];

export async function createDraftPositionAssignment(
  companyId: string,
  versionId: string,
  employeeId: string,
  body: {
    positionEntityId: string;
    workDepartmentEntityId?: string | null;
    startDate: string;
    endDate?: string | null;
    isPrimary?: boolean;
    assignmentType?: string;
  },
) {
  const res = await api.post<{ success: true; data: DraftPositionAssignmentRow }>(
    `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(versionId)}/draft/employees/${encodeURIComponent(employeeId)}/position-assignments`,
    body,
  );
  return res.data.data;
}

export async function patchDraftPositionAssignment(
  companyId: string,
  versionId: string,
  assignmentRowId: string,
  body: Record<string, unknown>,
) {
  const res = await api.patch<{ success: true; data: DraftPositionAssignmentRow }>(
    `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(versionId)}/draft/employee-position-assignments/${encodeURIComponent(assignmentRowId)}`,
    body,
  );
  return res.data.data;
}

export async function endDraftPositionAssignment(
  companyId: string,
  versionId: string,
  assignmentRowId: string,
  endDate: string,
) {
  const res = await api.post<{ success: true; data: DraftPositionAssignmentRow }>(
    `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(versionId)}/draft/employee-position-assignments/${encodeURIComponent(assignmentRowId)}/end`,
    { endDate },
  );
  return res.data.data;
}

export async function createDraftJobAssignment(
  companyId: string,
  versionId: string,
  employeeId: string,
  body: {
    jobEntityId: string;
    startDate: string;
    endDate?: string | null;
    isPrimary?: boolean;
    status?: string;
  },
) {
  const res = await api.post<{ success: true; data: DraftJobAssignmentRow }>(
    `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(versionId)}/draft/employees/${encodeURIComponent(employeeId)}/job-assignments`,
    body,
  );
  return res.data.data;
}

export async function changeDraftJobAssignment(
  companyId: string,
  versionId: string,
  employeeId: string,
  assignmentRowId: string,
  body: { newJobEntityId: string; effectiveDate: string; isPrimary?: boolean },
) {
  const res = await api.post<{ success: true; data: DraftJobAssignmentRow }>(
    `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(versionId)}/draft/employees/${encodeURIComponent(employeeId)}/job-assignments/${encodeURIComponent(assignmentRowId)}/change`,
    body,
  );
  return res.data.data;
}

export async function applyDraftEmployeePlacement(
  companyId: string,
  versionId: string,
  employeeId: string,
  body: {
    positionEntityId: string;
    jobEntityId: string;
    workDepartmentEntityId?: string | null;
    startDate: string;
    previousPositionEndDate?: string;
  },
) {
  const res = await api.post<{
    success: true;
    data: Awaited<ReturnType<typeof fetchDraftEmployeeAssignments>>;
  }>(
    `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(versionId)}/draft/employees/${encodeURIComponent(employeeId)}/placement`,
    body,
  );
  return res.data.data;
}

export type DraftImportSources = {
  live: { available: boolean; suggestedCaptureAsOfDate: string };
  versions: {
    id: string;
    versionNumber: number;
    title: string;
    status: string;
    captureAsOfDate: string;
  }[];
};

export async function fetchDraftImportSources(companyId: string, versionId: string) {
  const res = await api.get<{ success: true; data: DraftImportSources }>(
    `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(versionId)}/draft/import/sources`,
  );
  return res.data.data;
}

export async function fetchDraftImportCatalog(
  companyId: string,
  versionId: string,
  params: {
    source: "LIVE" | "VERSION";
    sourceVersionId?: string | null;
    captureAsOfDate?: string;
  },
) {
  const res = await api.get<{ success: true; data: Record<string, unknown> }>(
    `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(versionId)}/draft/import/catalog`,
    { params },
  );
  return res.data.data as {
    departments: { entityId: string; name: string }[];
    positions: { entityId: string; title: string }[];
    jobs: { entityId: string; title: string }[];
    employeePositionAssignments: {
      id: string;
      employeeDisplayName: string;
      positionEntityId: string;
    }[];
    employeeJobAssignments: {
      id: string;
      employeeDisplayName: string;
      jobEntityId: string;
    }[];
  };
}

export async function previewDraftImport(
  companyId: string,
  versionId: string,
  body: Record<string, unknown>,
) {
  const res = await api.post<{ success: true; data: Record<string, unknown> }>(
    `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(versionId)}/draft/import/preview`,
    body,
  );
  return res.data.data;
}

export async function applyDraftImport(
  companyId: string,
  versionId: string,
  body: Record<string, unknown>,
) {
  const res = await api.post<{ success: true; data: Record<string, unknown> }>(
    `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(versionId)}/draft/import`,
    body,
  );
  return res.data.data;
}

export async function deleteDraftPositionJobLink(
  companyId: string,
  versionId: string,
  positionEntityId: string,
  jobEntityId: string,
) {
  await api.delete(
    `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(versionId)}/draft/position-job-links`,
    { data: { positionEntityId, jobEntityId } },
  );
}