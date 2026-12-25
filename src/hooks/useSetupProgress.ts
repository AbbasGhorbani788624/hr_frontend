import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";

type StepId =
  | "competencies"
  | "organization"
  | "workforce"
  | "performanceCompetency"
  | "employees";

export type SetupStep = {
  id: StepId;
  order: number;
  title: string;
  description: string;
  to: string;
  done: boolean;
  optional?: boolean;
};

type ListEnvelope<T> = {
  success: true;
  data: T;
};

type DepartmentListData = {
  items: unknown[];
  meta: { total: number };
};

type PaginatedEmployees = {
  success: true;
  data: unknown[];
  pagination: { total: number };
};

type EntityProfileRow = {
  id: string;
  status: string;
};

export function useSetupProgress(companyId: string) {
  return useQuery({
    queryKey: ["company", companyId, "setup-progress"],
    enabled: Boolean(companyId),
    staleTime: 30_000,
    queryFn: async (): Promise<SetupStep[]> => {
      const base = `/companies/${encodeURIComponent(companyId)}`;

      const [
        competenciesRes,
        departmentsRes,
        positionsRes,
        jobsRes,
        employeesRes,
      ] = await Promise.all([
        api.get<PaginatedEmployees>(`${base}/competencies`, {
          params: { page: 1, limit: 1 },
        }),
        api.get<ListEnvelope<DepartmentListData>>(`${base}/departments`, {
          params: { page: 1, pageSize: 1, status: "ACTIVE" },
        }),
        api.get<{
          success: true;
          data: unknown[];
          pagination?: { total: number };
        }>("/company/positions", { params: { page: 1, limit: 1 } }),
        api.get<{
          success: true;
          data: unknown[];
          pagination?: { total: number };
        }>("/company/jobs", { params: { page: 1, limit: 1 } }),
        api.get<PaginatedEmployees>(`${base}/employees`, {
          params: { page: 1, limit: 5 },
        }),
      ]);

      const competencyTotal =
        competenciesRes.data.pagination?.total ??
        competenciesRes.data.data?.length ??
        0;
      const departmentTotal = departmentsRes.data.data.meta?.total ?? 0;
      const positionTotal = positionsRes.data.pagination?.total ?? 0;
      const jobTotal = jobsRes.data.pagination?.total ?? 0;

      let hasActiveDepartmentProfile = false;
      if (departmentTotal > 0) {
        const deptPage = await api.get<ListEnvelope<DepartmentListData>>(
          `${base}/departments`,
          { params: { page: 1, pageSize: 20, status: "ACTIVE" } },
        );
        for (const row of deptPage.data.data.items as { id: string }[]) {
          const profiles = await api.get<ListEnvelope<EntityProfileRow[]>>(
            `${base}/entity-profiles`,
            { params: { scope: "DEPARTMENT", departmentId: row.id } },
          );
          if (profiles.data.data.some((item) => item.status === "ACTIVE")) {
            hasActiveDepartmentProfile = true;
            break;
          }
        }
      }

      let employeeWithWorkDepartment = false;
      const employeeRows = employeesRes.data.data as { id: string }[];
      if (employeeRows.length > 0) {
        for (const employee of employeeRows.slice(0, 5)) {
          const assignments = await api.get<ListEnvelope<unknown[]>>(
            `${base}/employees/${encodeURIComponent(employee.id)}/position-assignments`,
          );
          const list = assignments.data.data;
          if (
            Array.isArray(list) &&
            list.some(
              (item) =>
                item &&
                typeof item === "object" &&
                "workDepartmentId" in item &&
                item.workDepartmentId,
            )
          ) {
            employeeWithWorkDepartment = true;
            break;
          }
        }
      }

      const steps: SetupStep[] = [
        {
          id: "competencies",
          order: 1,
          title: "بانک شایستگی",
          description: "حداقل یک شایستگی با سطح تعریف کنید.",
          to: "/competencies",
          done: competencyTotal > 0,
        },
        {
          id: "organization",
          order: 2,
          title: "واحدهای سازمانی",
          description: "واحد سازمانی موردنیاز برای انتساب کارمندان را بسازید.",
          to: "/structure?step=units",
          done: departmentTotal > 0,
        },
        {
          id: "workforce",
          order: 3,
          title: "مشاغل و پست‌ها",
          description: "ابتدا شغل، سپس پست متصل به واحد در گام‌های ساختار.",
          to:
            jobTotal > 0
              ? "/structure?step=positions"
              : "/structure?step=jobs",
          done: positionTotal > 0 && jobTotal > 0,
        },
        {
          id: "performanceCompetency",
          order: 4,
          title: "عملکرد و شایستگی‌های واحد",
          description: "اهداف عملکرد و شایستگی‌های مدیر را برای یک واحد ثبت کنید.",
          to: "/expectations",
          done: hasActiveDepartmentProfile,
        },
        {
          id: "employees",
          order: 5,
          title: "کارمند و واحد سازمانی",
          description: "کارمند با انتساب پست و واحد سازمانی (workDepartment).",
          to: "/people",
          done: employeeWithWorkDepartment,
        },
      ];

      return steps.sort((a, b) => a.order - b.order);
    },
  });
}
