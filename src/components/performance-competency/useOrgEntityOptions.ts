import { useQuery } from "@tanstack/react-query";
import {
  fetchAllActiveDepartments,
  fetchAllActiveJobs,
  fetchAllActivePositions,
  fetchEmployeeProfileOptions,
} from "../../lib/orgCatalogFetch";
import type { OrgEntityOption, OrgScope } from "./types";

function employeeLabel(employee: {
  person: { firstName: string; lastName: string };
  employeeCode: string | null;
}) {
  const name = `${employee.person.firstName} ${employee.person.lastName}`.trim();
  return employee.employeeCode
    ? `${name} (${employee.employeeCode})`
    : name;
}

export function useOrgEntityOptions(
  companyId: string,
  scope: OrgScope,
  companyName: string,
  includeEmployeeOptions = true,
) {
  const departmentsQuery = useQuery({
    queryKey: ["company", companyId, "departments", "all-active"],
    enabled: scope === "DEPARTMENT" && Boolean(companyId),
    queryFn: () => fetchAllActiveDepartments(companyId),
  });

  const positionsQuery = useQuery({
    queryKey: ["company", companyId, "positions", "active-options"],
    enabled: scope === "POSITION" && Boolean(companyId),
    queryFn: () => fetchAllActivePositions(),
  });

  const jobsQuery = useQuery({
    queryKey: ["company", companyId, "jobs", "active-options"],
    enabled: scope === "JOB" && Boolean(companyId),
    queryFn: () => fetchAllActiveJobs(),
  });

  const employeesQuery = useQuery({
    queryKey: ["company", companyId, "employees", "profile-options"],
    enabled:
      includeEmployeeOptions && scope === "EMPLOYEE" && Boolean(companyId),
    queryFn: () => fetchEmployeeProfileOptions(companyId),
  });

  let options: OrgEntityOption[] = [];
  let isLoading = false;
  let isEmpty = false;

  if (scope === "COMPANY") {
    options = companyId
      ? [{ id: companyId, label: companyName || "شرکت جاری" }]
      : [];
  } else if (scope === "DEPARTMENT") {
    isLoading = departmentsQuery.isLoading;
    options = (departmentsQuery.data ?? []).map((d) => ({
      id: d.id,
      label: d.name,
    }));
    isEmpty = !isLoading && options.length === 0;
  } else if (scope === "POSITION") {
    isLoading = positionsQuery.isLoading;
    options = (positionsQuery.data ?? []).map((p) => ({
      id: p.id,
      label: p.title,
    }));
    isEmpty = !isLoading && options.length === 0;
  } else if (scope === "JOB") {
    isLoading = jobsQuery.isLoading;
    options = (jobsQuery.data ?? []).map((j) => ({
      id: j.id,
      label: j.title,
    }));
    isEmpty = !isLoading && options.length === 0;
  } else if (scope === "EMPLOYEE") {
    isLoading = employeesQuery.isLoading;
    options = (employeesQuery.data ?? []).map((e) => ({
      id: e.id,
      label: employeeLabel(e),
    }));
    isEmpty = !isLoading && options.length === 0;
  }

  return { options, isLoading, isEmpty };
}