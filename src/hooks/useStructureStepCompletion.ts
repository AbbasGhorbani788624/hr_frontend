import { useQuery } from "@tanstack/react-query";
import type { StructureStepId } from "../components/structure/structureStepSearchParams";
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

export function useStructureStepCompletion(companyId: string) {
  return useQuery({
    queryKey: ["company", companyId, "structure-step-completion"],
    enabled: Boolean(companyId),
    staleTime: 30_000,
    queryFn: async (): Promise<StructureStepCompletion> => {
      const base = `/companies/${encodeURIComponent(companyId)}`;

      const [departmentsRes, positionsRes, jobsRes, linksRes] =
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
          api.get<ListEnvelope<unknown[]>>(`${base}/position-job-requirements`),
        ]);

      const departmentTotal = departmentsRes.data.data.meta?.total ?? 0;
      const positionTotal =
        positionsRes.data.pagination?.total ??
        positionsRes.data.data?.length ??
        0;
      const jobTotal =
        jobsRes.data.pagination?.total ?? jobsRes.data.data?.length ?? 0;
      const linkList = linksRes.data.data;
      const linkTotal = Array.isArray(linkList) ? linkList.length : 0;

      const hasUnits = departmentTotal > 0;
      const hasPositions = positionTotal > 0;
      const hasJobs = jobTotal > 0;
      const hasLinks = linkTotal > 0;

      return {
        overview: hasUnits && hasPositions && hasJobs,
        units: hasUnits,
        positions: hasPositions,
        jobs: hasJobs,
        links: hasLinks,
      };
    },
  });
}