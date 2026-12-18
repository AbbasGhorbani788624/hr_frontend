import type { EvaluationEmployee } from "./api";

export function employeePersonName(employee: EvaluationEmployee): string {
  return `${employee.person.firstName ?? ""} ${employee.person.lastName ?? ""}`.trim();
}

export function resolveEmployeePersonName(
  employeeId: string,
  fallbackLabel: string,
  pools: EvaluationEmployee[][],
): string {
  for (const list of pools) {
    const employee = list.find((item) => item.id === employeeId);
    if (employee) {
      const name = employeePersonName(employee);
      if (name) {
        return name;
      }
    }
  }
  return fallbackLabel.replace(/\s*[\(（][^)）]*[\)）]\s*$/, "").trim();
}