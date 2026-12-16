import { api } from "../../lib/api";
import type { EmployeeScopeOption } from "./EmployeeScopeSelector";
import type { OrgScope } from "./types";

export type HubTab = "goals" | "competency";

export function parseEmployeeIdsParam(value: string | null): string[] {
  if (!value?.trim()) return [];
  return value
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
}

export function employeeIdsToParam(employees: EmployeeScopeOption[]): string | null {
  if (employees.length === 0) return null;
  return employees.map((e) => e.id).join(",");
}

export function buildExpectationsSearchParams(input: {
  tab: HubTab;
  scope: OrgScope;
  entityId: string;
  companyId: string;
  selectedEmployees: EmployeeScopeOption[];
}): URLSearchParams {
  const params = new URLSearchParams();
  params.set("tab", input.tab);
  params.set("scope", input.scope);

  if (input.scope === "COMPANY") {
    return params;
  }

  if (input.scope === "EMPLOYEE") {
    const employeeIds = employeeIdsToParam(input.selectedEmployees);
    if (employeeIds) params.set("employeeIds", employeeIds);
    if (input.entityId) params.set("ownerId", input.entityId);
    return params;
  }

  if (input.entityId) params.set("ownerId", input.entityId);
  return params;
}

export async function fetchEmployeeScopeOptions(
  companyId: string,
  ids: string[],
): Promise<EmployeeScopeOption[]> {
  const unique = [...new Set(ids.filter(Boolean))];
  if (unique.length === 0) return [];

  const results = await Promise.all(
    unique.map(async (id) => {
      try {
        const res = await api.get<{
          success: true;
          data: {
            id: string;
            employeeCode: string | null;
            person: { firstName: string; lastName: string };
            orgContext?: {
              jobTitle: string | null;
              positionTitle: string | null;
              workDepartmentName: string | null;
            } | null;
          };
        }>(
          `/companies/${encodeURIComponent(companyId)}/employees/${encodeURIComponent(id)}`,
          { params: { includeOrgContext: true } },
        );
        const employee = res.data.data;
        return {
          id: employee.id,
          name: `${employee.person.firstName} ${employee.person.lastName}`.trim(),
          employeeCode: employee.employeeCode,
          jobTitle: employee.orgContext?.jobTitle ?? null,
          positionTitle: employee.orgContext?.positionTitle ?? null,
          departmentName: employee.orgContext?.workDepartmentName ?? null,
        } satisfies EmployeeScopeOption;
      } catch {
        return null;
      }
    }),
  );

  return results.filter((row): row is EmployeeScopeOption => row !== null);
}