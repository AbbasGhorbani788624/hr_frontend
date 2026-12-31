import type { QueryClient } from "@tanstack/react-query";
import { api } from "../api";
import type { OrgStructureVersionContent } from "../orgStructureVersionTypes";
import {
  applyDraftEmployeePlacement,
  changeDraftJobAssignment,
  endDraftPositionAssignment,
  fetchDraftContent,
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
  const looksLikeUuid = (value: string) =>
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

  const draftContentQueryKey = [
    "company",
    companyId,
    "org-structure-draft-content",
    versionId,
  ] as const;

  const resolveContent = (): OrgStructureVersionContent => {
    const cached = queryClient.getQueryData<OrgStructureVersionContent>([
      ...draftContentQueryKey,
    ]);
    return cached ?? content;
  };

  return {
    mode: "draft",
    async listEmployeeRows({ page, limit, search }) {
      const snapshot = resolveContent();
      const rowsAsOf = toDay(snapshot.captureAsOfDate);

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

      const titleFor = (id: string | null) => {
        if (!id) {
          return null;
        }
        const title = snapshot.positions.find((row) => row.entityId === id)?.title;
        if (title) {
          return title;
        }
        return looksLikeUuid(id) ? "پست در این نسخه نیست" : id;
      };

      const jobTitleFor = (id: string | null) => {
        if (!id) {
          return null;
        }
        const title = snapshot.jobs.find((row) => row.entityId === id)?.title;
        if (title) {
          return title;
        }
        return looksLikeUuid(id) ? "شغل در این نسخه نیست" : id;
      };

      const departmentForPosition = (positionEntityId: string | null) => {
        if (!positionEntityId) {
          return null;
        }
        const position = snapshot.positions.find((row) => row.entityId === positionEntityId);
        const deptId = position?.departmentEntityId;
        if (!deptId) {
          return position?.departmentName ?? null;
        }
        return (
          snapshot.departments.find((row) => row.entityId === deptId)?.name ??
          position?.departmentName ??
          null
        );
      };

      const rows: EmployeePlacementRow[] = res.data.data.map((employee) => {
        const name = `${employee.person.firstName} ${employee.person.lastName}`.trim();
        const pos = activePrimaryPosition(snapshot, employee.id, rowsAsOf);
        const job = activePrimaryJob(snapshot, employee.id, rowsAsOf);
        const activePositionId = pos?.positionEntityId ?? null;
        return {
          employeeId: employee.id,
          employeeCode: employee.employeeCode,
          displayName: name,
          activePositionId,
          activePositionTitle: titleFor(activePositionId),
          activeJobId: job?.jobEntityId ?? null,
          activeJobTitle: jobTitleFor(job?.jobEntityId ?? null),
          activeWorkDepartmentName: departmentForPosition(activePositionId),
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
      const snapshot = resolveContent();
      return {
        positions: snapshot.positions
          .filter((row) => row.status === "ACTIVE")
          .map((row) => ({
            id: row.entityId,
            title: row.title,
            departmentId: row.departmentEntityId,
            capacity: row.capacity,
          })),
        jobs: snapshot.jobs
          .filter((row) => row.status === "ACTIVE")
          .map((row) => ({ id: row.entityId, title: row.title })),
        departments: snapshot.departments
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
      await queryClient.fetchQuery({
        queryKey: [...draftContentQueryKey],
        queryFn: () => fetchDraftContent(companyId, versionId),
      });
      await queryClient.invalidateQueries({
        queryKey: ["company", companyId, "draft-structure-step-completion", versionId],
      });
      await queryClient.invalidateQueries({
        queryKey: ["company", companyId, "structure-placement"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["draft-placement-rows", companyId, versionId],
      });
      await queryClient.invalidateQueries({
        queryKey: ["draft-placement-catalogs", companyId, versionId],
      });
      await queryClient.invalidateQueries({
        queryKey: ["draft-employee-assignments", companyId, versionId],
      });
      await queryClient.refetchQueries({
        queryKey: ["company", companyId, "structure-placement"],
        type: "active",
      });
      await queryClient.refetchQueries({
        queryKey: ["draft-placement-rows", companyId, versionId],
        type: "active",
      });
    },
  };
}