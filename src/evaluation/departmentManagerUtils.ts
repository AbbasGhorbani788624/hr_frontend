import type { EvaluationDepartment } from "./api";

export function findDepartmentManager(
  department: EvaluationDepartment,
  departments: EvaluationDepartment[],
) {
  const visited = new Set<string>();
  let current: EvaluationDepartment | undefined = department;
  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    if (current.resolvedManager?.managerEmployee) {
      return {
        manager: current.resolvedManager.managerEmployee,
        departmentId: current.id,
        departmentName: current.name,
      };
    }
    const parentId: string | null = current.parentId;
    current = parentId
      ? departments.find((item) => item.id === parentId)
      : undefined;
  }
  return null;
}

export function departmentManagerLabel(
  department: EvaluationDepartment,
  departments: EvaluationDepartment[],
): string {
  const effectiveManager = findDepartmentManager(department, departments);
  const managerName = effectiveManager?.manager
    ? `${effectiveManager.manager.firstName ?? ""} ${effectiveManager.manager.lastName ?? ""}`.trim()
    : null;
  if (managerName) {
    return effectiveManager?.departmentId === department.id
      ? `مدیر واحد: ${managerName}`
      : `مدیر واحد بالادست: ${managerName}`;
  }
  if (department.resolvedManager?.ambiguous) {
    return "مدیر نامشخص (چند انتساب فعال)";
  }
  if (department.managerPositionId) {
    return "سمت مدیر خالی است";
  }
  return "مدیری برای این واحد تعریف نشده";
}