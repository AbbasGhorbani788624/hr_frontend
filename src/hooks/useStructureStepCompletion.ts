import { useQuery } from "@tanstack/react-query";
import type { StructureStepId } from "../components/structure/structureStepSearchParams";
import { getEmployeeOrgHealth } from "../components/employees/employeeOrgHealth";
import { api } from "../lib/api";

export type StructureStepCompletion = Record<StructureStepId, boolean>;

type DepartmentListData = {
  items: unknown[];
  meta: { total: number };
};

type ListEnvelope<T> = {
  success: true;
  data: T;
};

type EmployeeListRow = {
  orgContext?: {
    workDepartmentName: string | null;
    positionTitle: string | null;
    jobTitle: string | null;
    positionAssignmentTiming: string;
    jobAssignmentTiming: string;
  } | null;
};

async function allActiveEmployeesHaveCompletePlacement(
  companyId: string,
): Promise<boolean> {
  const base = `/companies/${encodeURIComponent(companyId)}/employees`;
  const first = await api.get<{
    success: true;
    data: EmployeeListRow[];
    pagination?: { total: number; totalPages: number };
  }>(base, {
    params: {
      page: 1,
      limit: 100,
      employmentStatus: "ACTIVE",
      includeOrgContext: true,
    },
  });

  const total = first.data.pagination?.total ?? first.data.data.length;
  if (total === 0) {
    return false;
  }

  const totalPages = first.data.pagination?.totalPages ?? 1;

  for (let page = 1; page <= totalPages; page += 1) {
    const res =
      page === 1
        ? first
        : await api.get<{
            success: true;
            data: EmployeeListRow[];
          }>(base, {
            params: {
              page,
              limit: 100,
              employmentStatus: "ACTIVE",
              includeOrgContext: true,
            },
          });

    for (const row of res.data.data) {
      if (getEmployeeOrgHealth(row.orgContext).level !== "complete") {
        return false;
      }
    }
  }

  return true;
}

export function useStructureStepCompletion(companyId: string) {
  return useQuery({
    queryKey: ["company", companyId, "structure-step-completion"],
    enabled: Boolean(companyId),
    staleTime: 30_000,
    queryFn: async (): Promise<StructureStepCompletion> => {
      const base = `/companies/${encodeURIComponent(companyId)}`;

      const [departmentsRes, positionsRes, jobsRes, assignmentsComplete] =
        await Promise.all([
        api.get<ListEnvelope<DepartmentListData>>(`${base}/departments`, {
          params: { page: 1, pageSize: 1, status: "ACTIVE" },
        }),
        api.get<{
          success: true;
          data: unknown[];
          pagination?: { total: number };
        }>("/company/positions", {
          params: { page: 1, limit: 1, status: "ACTIVE" },
        }),
        api.get<{
          success: true;
          data: unknown[];
          pagination?: { total: number };
        }>("/company/jobs", {
          params: { page: 1, limit: 1, status: "ACTIVE" },
        }),
        allActiveEmployeesHaveCompletePlacement(companyId),
      ]);

      const departmentTotal = departmentsRes.data.data.meta?.total ?? 0;
      const positionTotal =
        positionsRes.data.pagination?.total ??
        positionsRes.data.data?.length ??
        0;
      const jobTotal =
        jobsRes.data.pagination?.total ?? jobsRes.data.data?.length ?? 0;

      const hasUnits = departmentTotal > 0;
      const hasPositions = positionTotal > 0;
      const hasJobs = jobTotal > 0;

      return {
        overview: hasUnits && hasPositions && hasJobs,
        units: hasUnits,
        positions: hasPositions,
        jobs: hasJobs,
        assignments: assignmentsComplete,
        versions: false,
      };
    },
  });
}