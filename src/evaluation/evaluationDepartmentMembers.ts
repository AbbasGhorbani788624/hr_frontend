import { listEvaluationEmployees } from "./api";

export async function fetchAllActiveEmployeeIdsInDepartment(
  companyId: string,
  departmentId: string,
): Promise<string[]> {
  const ids: string[] = [];
  let page = 1;
  let totalPages = 1;
  while (page <= totalPages) {
    const response = await listEvaluationEmployees(
      companyId,
      page,
      "",
      departmentId,
    );
    for (const employee of response.data ?? []) {
      if (employee.employmentStatus === "ACTIVE") {
        ids.push(employee.id);
      }
    }
    totalPages = response.pagination?.totalPages ?? 1;
    page += 1;
  }
  return ids;
}