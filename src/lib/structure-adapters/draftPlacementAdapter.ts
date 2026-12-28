import type { QueryClient } from "@tanstack/react-query";
import { api } from "../api";
import type { OrgStructureVersionContent } from "../orgStructureVersionTypes";
import {
  applyDraftEmployeePlacement,
  changeDraftJobAssignment,
  endDraftPositionAssignment,
  fetchDraftEmployeeAssignments,
  patchDraftPositionAssignment,
} from "../orgStructureVersionDraftApi";
import type { EmployeePlacementRow, StructurePlacementAdapter } from "./types";

const toDay = (value: string) => value.slice(0, 10);

const activePrimaryPosition = (
  content: OrgStructureVersionContent,
  employeeId: string,
  asOf: string,
) => {
  for (const row of content.employeePositionAssignments ?? []) {
    if (row.employeeId !== employeeId) continue;
    if (!row.isPrimary || row.status !== "ACTIVE") continue;
    if (toDay(row.startDate) > asOf) continue;
    if (row.endDate && toDay(row.endDate) <= asOf) continue;
    return row;
  }
  return null;
};

const activePrimaryJob = (
  content: OrgStructureVersionContent,
  employeeId: string,
  asOf: string,
) => {
  for (const row of content.employeeJobAssignments ?? []) {
    if (row.employeeId !== employeeId) continue;
    if (!row.isPrimary || row.status !== "ACTIVE") continue;
    if (toDay(row.startDate) > asOf) continue;
    if (row.endDate && toDay(row.endDate) <= asOf) continue;
    return row;
  }
  return null;
};

export function createDraftPlacementAdapter(
  companyId: string,
  versionId: string,
  content: OrgStructureVersionContent,
  queryClient: QueryClient,
): StructurePlacementAdapter {
  const asOf = toDay(content.captureAsOfDate);
  const positionTitle = (id: string | null) =>
    id ? content.positions.find((row) => row.entityId === id)?.title ?? id : null;
  const jobTitle = (id: string | null) =>
    id ? content.jobs.find((row) => row.entityId === id)?.title ?? id : null;

  return {
    mode: "draft",
    async listEmployeeRows({ page, limit, search }) {
      const res = await api.get<{
        success: true;
        data: Array<{
          id: string;
          employeeCode: string | null;
          person: { firstName: string; lastName: string };
        }>;
        pagination?: { total: number; totalPages: number };
      }>(`/companies/${encodeURIComponent(companyId)}/employees`, {
        params: {
          page,
          limit,
          search: search || undefined,
          employmentStatus: "ACTIVE",
        },
      });

      const rows: EmployeePlacementRow[] = res.data.data.map((employee) => {
        const name = `${employee.person.firstName} ${employee.person.lastName}`.trim();
        const pos = activePrimaryPosition(content, employee.id, asOf);
        const job = activePrimaryJob(content, employee.id, asOf);
        return {
          employeeId: employee.id,
          employeeCode: employee.employeeCode,
          displayName: name,
          activePositionId: pos?.positionEntityId ?? null,
          activePositionTitle: positionTitle(pos?.positionEntityId ?? null),
          activeJobId: job?.jobEntityId ?? null,
          activeJobTitle: jobTitle(job?.jobEntityId ?? null),
          positionStatus: pos?.status ?? null,
          jobStatus: job?.status ?? null,
        };
      });

      return {
        rows,
        total: res.data.pagination?.total ?? rows.length,
        totalPages: res.data.pagination?.totalPages ?? 1,
      };
    },
    async getCatalogs() {
      return {
        positions: content.positions
          .filter((row) => row.status === "ACTIVE")
          .map((row) => ({
            id: row.entityId,
            title: row.title,
            departmentId: row.departmentEntityId,
            capacity: row.capacity,
          })),
        jobs: content.jobs
          .filter((row) => row.status === "ACTIVE")
          .map((row) => ({ id: row.entityId, title: row.title })),
        departments: content.departments
          .filter((row) => row.status === "ACTIVE")
          .map((row) => ({ id: row.entityId, name: row.name })),
      };
    },
    getEmployeeAssignments(employeeId) {
      return fetchDraftEmployeeAssignments(companyId, versionId, employeeId);
    },
    applyPlacement(employeeId, body) {
      return applyDraftEmployeePlacement(companyId, versionId, employeeId, body);
    },
    endPositionAssignment(assignmentRowId, endDate) {
      return endDraftPositionAssignment(companyId, versionId, assignmentRowId, endDate);
    },
    patchPositionAssignment(assignmentRowId, body) {
      return patchDraftPositionAssignment(companyId, versionId, assignmentRowId, body);
    },
    changeJobAssignment(employeeId, assignmentRowId, body) {
      return changeDraftJobAssignment(
        companyId,
        versionId,
        employeeId,
        assignmentRowId,
        body,
      );
    },
    async invalidateQueries() {
      await queryClient.invalidateQueries({
        queryKey: ["company", companyId, "org-structure-draft-content", versionId],
      });
      await queryClient.invalidateQueries({
        queryKey: ["company", companyId, "draft-structure-step-completion", versionId],
      });
    },
  };
}