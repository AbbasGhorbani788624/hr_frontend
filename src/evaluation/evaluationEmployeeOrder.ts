import type { EvaluationEmployee } from "./api";

export function sortEmployeesByManagerHierarchy(
  employees: EvaluationEmployee[],
) {
  const employeesById = new Map(
    employees.map((employee) => [employee.id, employee]),
  );
  const managerIds = new Set(
    employees
      .map((employee) => employee.orgContext?.directManagerEmployeeId)
      .filter((managerId): managerId is string =>
        Boolean(managerId && employeesById.has(managerId)),
      ),
  );
  const depthById = new Map<string, number>();

  const managerDepth = (employee: EvaluationEmployee) => {
    const knownDepth = depthById.get(employee.id);
    if (knownDepth !== undefined) return knownDepth;

    let depth = 0;
    let managerId = employee.orgContext?.directManagerEmployeeId ?? null;
    const visited = new Set([employee.id]);
    while (
      managerId &&
      employeesById.has(managerId) &&
      !visited.has(managerId)
    ) {
      visited.add(managerId);
      depth += 1;
      managerId =
        employeesById.get(managerId)?.orgContext?.directManagerEmployeeId ??
        null;
    }

    depthById.set(employee.id, depth);
    return depth;
  };

  return [...employees].sort((left, right) => {
    const depthDifference = managerDepth(left) - managerDepth(right);
    if (depthDifference !== 0) return depthDifference;

    const managerDifference =
      Number(managerIds.has(right.id)) - Number(managerIds.has(left.id));
    if (managerDifference !== 0) return managerDifference;

    const leftName = `${left.person.firstName} ${left.person.lastName}`.trim();
    const rightName = `${right.person.firstName} ${right.person.lastName}`.trim();
    return (
      leftName.localeCompare(rightName, "fa") ||
      left.id.localeCompare(right.id)
    );
  });
}
