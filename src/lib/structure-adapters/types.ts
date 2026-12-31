import type { OrgStructureVersionContent } from "../orgStructureVersionTypes";

export type PlacementCatalogPosition = {
  id: string;
  title: string;
  departmentId: string | null;
  capacity?: number;
};

export type PlacementCatalogJob = { id: string; title: string };
export type PlacementCatalogDepartment = { id: string; name: string };

export type SnapshotPositionAssignment = NonNullable<
  OrgStructureVersionContent["employeePositionAssignments"]
>[number];

export type SnapshotJobAssignment = NonNullable<
  OrgStructureVersionContent["employeeJobAssignments"]
>[number];

export type EmployeePlacementRow = {
  employeeId: string;
  employeeCode: string | null;
  displayName: string;
  activePositionId: string | null;
  activePositionTitle: string | null;
  activeJobId: string | null;
  activeJobTitle: string | null;
  activeWorkDepartmentName?: string | null;
  positionStatus: string | null;
  jobStatus: string | null;
};

export type StructurePlacementAdapter = {
  mode: "live" | "draft";
  listEmployeeRows(params: {
    page: number;
    limit: number;
    search?: string;
  }): Promise<{ rows: EmployeePlacementRow[]; total: number; totalPages: number }>;
  getCatalogs(): Promise<{
    positions: PlacementCatalogPosition[];
    jobs: PlacementCatalogJob[];
    departments: PlacementCatalogDepartment[];
  }>;
  getEmployeeAssignments(employeeId: string): Promise<{
    positionAssignments: SnapshotPositionAssignment[];
    jobAssignments: SnapshotJobAssignment[];
  }>;
  applyPlacement(
    employeeId: string,
    body: {
      positionEntityId: string;
      jobEntityId: string;
      workDepartmentEntityId?: string | null;
      startDate: string;
      previousPositionEndDate?: string;
    },
  ): Promise<unknown>;
  endPositionAssignment(assignmentRowId: string, endDate: string): Promise<unknown>;
  patchPositionAssignment(
    assignmentRowId: string,
    body: Record<string, unknown>,
  ): Promise<unknown>;
  changeJobAssignment(
    employeeId: string,
    assignmentRowId: string,
    body: { newJobEntityId: string; effectiveDate: string; isPrimary?: boolean },
  ): Promise<unknown>;
  invalidateQueries(): Promise<void>;
};