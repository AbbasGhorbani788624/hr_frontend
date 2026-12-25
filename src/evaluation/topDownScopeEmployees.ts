import {
  listEvaluationEmployees,
  type EvaluationDepartment,
  type EvaluationEmployee,
} from "./api";
import { findDepartmentManager } from "./departmentManagerUtils";
import { getDepartmentSubtreeIds } from "./orgDepartmentTree";
import type { TopDownDepartmentScope } from "./topDownDepartmentScope";

export async function loadEmployeesInTopDownScope(
  companyId: string,
  departmentScopes: TopDownDepartmentScope[],
  departments: EvaluationDepartment[],
  employeeIds: string[],
): Promise<Map<string, EvaluationEmployee>> {
  const map = new Map<string, EvaluationEmployee>();

  const ingestPage = (employees: EvaluationEmployee[]) => {
    for (const employee of employees) {
      if (employee.employmentStatus === "ACTIVE") {
        map.set(employee.id, employee);
      }
    }
  };

  if (departmentScopes.length > 0) {
    const departmentIdSet = new Set<string>();
    for (const scope of departmentScopes) {
      const expanded = scope.includeDescendants
        ? getDepartmentSubtreeIds(departments, scope.departmentId)
        : [scope.departmentId];
      for (const id of expanded) {
        departmentIdSet.add(id);
      }
    }
    const scope = [...departmentIdSet];
    let page = 1;
    let totalPages = 1;
    while (page <= totalPages) {
      const response = await listEvaluationEmployees(
        companyId,
        page,
        "",
        scope,
      );
      ingestPage(response.data ?? []);
      totalPages = response.pagination?.totalPages ?? 1;
      page += 1;
    }
  }

  if (employeeIds.length > 0) {
    let page = 1;
    let totalPages = 1;
    while (page <= totalPages) {
      const response = await listEvaluationEmployees(companyId, page, "");
      for (const employee of response.data ?? []) {
        if (employeeIds.includes(employee.id)) {
          ingestPage([employee]);
        }
      }
      totalPages = response.pagination?.totalPages ?? 1;
      page += 1;
      if (employeeIds.every((id) => map.has(id))) {
        break;
      }
    }
  }

  return map;
}

export function resolveScopeDepartmentIdForEmployee(
  employee: EvaluationEmployee,
  departments: EvaluationDepartment[],
  selectedDepartmentIds: string[],
): string | null {
  if (selectedDepartmentIds.length === 0) {
    return null;
  }
  const selected = new Set(selectedDepartmentIds);
  const byName = departments.find(
    (department) =>
      department.name === employee.orgContext?.workDepartmentName,
  );
  let currentId = byName?.id ?? null;
  while (currentId) {
    if (selected.has(currentId)) {
      return currentId;
    }
    const department = departments.find((item) => item.id === currentId);
    currentId = department?.parentId ?? null;
  }
  return null;
}

export function resolveTopDownDepartmentManagerEvaluatorId(
  evaluatee: EvaluationEmployee,
  departments: EvaluationDepartment[],
  selectedDepartmentIds: string[],
): string | null {
  const scopeDeptId = resolveScopeDepartmentIdForEmployee(
    evaluatee,
    departments,
    selectedDepartmentIds,
  );
  if (!scopeDeptId) {
    return null;
  }
  const department = departments.find((item) => item.id === scopeDeptId);
  if (!department) {
    return null;
  }
  const manager = findDepartmentManager(department, departments);
  if (!manager || manager.manager.id === evaluatee.id) {
    return null;
  }
  return manager.manager.id;
}

export function evaluateeNeedsCrossUnitEvaluator(input: {
  evaluateeId: string;
  evaluateeDepartmentName: string | null;
  warningCode: string | null;
  departments: EvaluationDepartment[];
  selectedDepartmentIds: string[];
}): boolean {
  if (input.warningCode === "EVALUATOR_REQUIRED") {
    return true;
  }
  for (const departmentId of input.selectedDepartmentIds) {
    const department = input.departments.find((item) => item.id === departmentId);
    if (!department) continue;
    const manager = findDepartmentManager(department, input.departments);
    if (manager?.manager.id === input.evaluateeId) {
      return true;
    }
  }
  const byName = input.departments.find(
    (department) => department.name === input.evaluateeDepartmentName,
  );
  if (byName) {
    const manager = findDepartmentManager(byName, input.departments);
    if (manager?.manager.id === input.evaluateeId) {
      return true;
    }
  }
  return false;
}

function collectManagersAboveInSameUnit(
  evaluatee: EvaluationEmployee,
  employeeById: Map<string, EvaluationEmployee>,
  departments: EvaluationDepartment[],
): Set<string> {
  const allowed = new Set<string>();
  const deptName = evaluatee.orgContext?.workDepartmentName;
  if (!deptName) {
    return allowed;
  }

  const department = departments.find((item) => item.name === deptName);
  if (department) {
    const manager = findDepartmentManager(department, departments);
    if (manager?.manager.id && manager.manager.id !== evaluatee.id) {
      allowed.add(manager.manager.id);
    }
  }

  let currentManagerId = evaluatee.orgContext?.directManagerEmployeeId ?? null;
  const visited = new Set<string>();
  while (currentManagerId && !visited.has(currentManagerId)) {
    visited.add(currentManagerId);
    const manager = employeeById.get(currentManagerId);
    if (!manager) {
      break;
    }
    if (manager.orgContext?.workDepartmentName !== deptName) {
      break;
    }
    if (currentManagerId !== evaluatee.id) {
      allowed.add(currentManagerId);
    }
    currentManagerId = manager.orgContext?.directManagerEmployeeId ?? null;
  }

  return allowed;
}

export function filterTopDownReviewerOptions(
  scopeEmployees: EvaluationEmployee[],
  evaluatee: EvaluationEmployee,
  departments: EvaluationDepartment[],
  requiresOrgWidePicker: boolean,
  companyAdmins: EvaluationEmployee[],
  orgWideCandidates: EvaluationEmployee[],
  currentEvaluatorId?: string,
): EvaluationEmployee[] {
  if (requiresOrgWidePicker) {
    const merged = new Map<string, EvaluationEmployee>();
    for (const employee of [...companyAdmins, ...orgWideCandidates]) {
      if (employee.id !== evaluatee.id) {
        merged.set(employee.id, employee);
      }
    }
    if (currentEvaluatorId && !merged.has(currentEvaluatorId)) {
      const current = scopeEmployees.find(
        (item) => item.id === currentEvaluatorId,
      );
      if (current) {
        merged.set(current.id, current);
      }
    }
    return [...merged.values()];
  }

  const employeeById = new Map(scopeEmployees.map((item) => [item.id, item]));
  const allowedIds = collectManagersAboveInSameUnit(
    evaluatee,
    employeeById,
    departments,
  );

  return scopeEmployees.filter(
    (employee) =>
      employee.id !== evaluatee.id && allowedIds.has(employee.id),
  );
}

function departmentNamesForIds(
  departmentIds: string[],
  departments: EvaluationDepartment[],
): Set<string> {
  const names = new Set<string>();
  for (const id of departmentIds) {
    const department = departments.find((item) => item.id === id);
    if (department?.name) {
      names.add(department.name);
    }
  }
  return names;
}

function employeeWorksInDepartmentNames(
  employee: EvaluationEmployee,
  departmentNames: Set<string>,
): boolean {
  const workName = employee.orgContext?.workDepartmentName;
  return Boolean(workName && departmentNames.has(workName));
}

function resolveBottomUpManagedDepartmentIds(
  evaluateeId: string,
  evaluateeDepartmentName: string | null,
  departments: EvaluationDepartment[],
  selectedDepartmentIds: string[],
): string[] {
  const managedRootIds = new Set<string>();

  const considerDepartment = (department: EvaluationDepartment | undefined) => {
    if (!department) {
      return;
    }
    const manager = findDepartmentManager(department, departments);
    if (
      manager?.manager.id === evaluateeId &&
      manager.departmentId === department.id
    ) {
      managedRootIds.add(department.id);
    }
  };

  for (const departmentId of selectedDepartmentIds) {
    considerDepartment(departments.find((item) => item.id === departmentId));
  }
  considerDepartment(
    departments.find((item) => item.name === evaluateeDepartmentName),
  );

  return [...managedRootIds];
}

/** واحدهای فرزندِ مستقیم/غیرمستقیم زیر مدیری که ارزیابی‌شونده است */
export function resolveBottomUpChildDepartmentIds(
  evaluateeId: string,
  evaluateeDepartmentName: string | null,
  departments: EvaluationDepartment[],
  selectedDepartmentIds: string[],
): string[] {
  const managedRootIds = resolveBottomUpManagedDepartmentIds(
    evaluateeId,
    evaluateeDepartmentName,
    departments,
    selectedDepartmentIds,
  );

  const childIds = new Set<string>();
  for (const rootId of managedRootIds) {
    for (const id of getDepartmentSubtreeIds(departments, rootId)) {
      if (id !== rootId) {
        childIds.add(id);
      }
    }
  }
  return [...childIds];
}

function employeeReportsToManagerInSameUnit(
  employee: EvaluationEmployee,
  managerId: string,
  employeeById: Map<string, EvaluationEmployee>,
): boolean {
  const deptName = employee.orgContext?.workDepartmentName;
  if (!deptName || employee.id === managerId) {
    return false;
  }
  let current = employee.orgContext?.directManagerEmployeeId ?? null;
  const visited = new Set<string>();
  while (current && !visited.has(current)) {
    visited.add(current);
    if (current === managerId) {
      return true;
    }
    const manager = employeeById.get(current);
    if (!manager || manager.orgContext?.workDepartmentName !== deptName) {
      return false;
    }
    current = manager.orgContext?.directManagerEmployeeId ?? null;
  }
  return false;
}

/** bottom-up: evaluatee = مدیر؛ ارزیاب = همان واحد؛ برای مدیر واحد + واحدهای پایین‌تر */
export function filterBottomUpEvaluatorOptions(
  scopeEmployees: EvaluationEmployee[],
  managerEvaluatee: EvaluationEmployee,
  allowsLowerUnitEvaluators: boolean,
  companyAdmins: EvaluationEmployee[],
  departments: EvaluationDepartment[],
  selectedDepartmentIds: string[],
  currentEvaluatorId?: string,
): EvaluationEmployee[] {
  const employeeById = new Map(scopeEmployees.map((item) => [item.id, item]));
  const childDeptIds = allowsLowerUnitEvaluators
    ? resolveBottomUpChildDepartmentIds(
        managerEvaluatee.id,
        managerEvaluatee.orgContext?.workDepartmentName ?? null,
        departments,
        selectedDepartmentIds,
      )
    : [];
  const childDeptNames = departmentNamesForIds(childDeptIds, departments);
  const managedDeptIds = allowsLowerUnitEvaluators
    ? resolveBottomUpManagedDepartmentIds(
        managerEvaluatee.id,
        managerEvaluatee.orgContext?.workDepartmentName ?? null,
        departments,
        selectedDepartmentIds,
      )
    : [];
  const managedDeptNames = departmentNamesForIds(managedDeptIds, departments);

  const isAllowed = (employee: EvaluationEmployee) => {
    if (employee.id === managerEvaluatee.id) {
      return false;
    }
    if (
      employeeReportsToManagerInSameUnit(
        employee,
        managerEvaluatee.id,
        employeeById,
      )
    ) {
      return true;
    }
    if (
      allowsLowerUnitEvaluators &&
      managedDeptNames.size > 0 &&
      employeeWorksInDepartmentNames(employee, managedDeptNames)
    ) {
      return true;
    }
    if (allowsLowerUnitEvaluators && childDeptNames.size > 0) {
      if (!currentEvaluatorId) {
        return false;
      }
      const currentEvaluator = scopeEmployees.find(
        (item) => item.id === currentEvaluatorId,
      );
      if (
        currentEvaluator &&
        isLowestInUnitHierarchy(currentEvaluator, scopeEmployees) &&
        employeeWorksInDepartmentNames(employee, childDeptNames)
      ) {
        return true;
      }
    }
    return false;
  };

  const merged = new Map<string, EvaluationEmployee>();
  if (allowsLowerUnitEvaluators) {
    for (const admin of companyAdmins) {
      if (admin.id !== managerEvaluatee.id) {
        merged.set(admin.id, admin);
      }
    }
  }
  for (const employee of scopeEmployees) {
    if (isAllowed(employee)) {
      merged.set(employee.id, employee);
    }
  }
  if (currentEvaluatorId && !merged.has(currentEvaluatorId)) {
    const current = scopeEmployees.find(
      (item) => item.id === currentEvaluatorId,
    );
    if (current) {
      merged.set(current.id, current);
    }
  }
  return [...merged.values()];
}

export function isEmployeeUnitManager(
  employeeId: string,
  departments: EvaluationDepartment[],
): boolean {
  for (const department of departments) {
    const manager = findDepartmentManager(department, departments);
    if (manager?.manager.id === employeeId) {
      return true;
    }
  }
  return false;
}

/** گزینهٔ «همه ارزیابِ مدیر واحد» فقط وقتی مدیر واحد واقعاً در دامنه است */
export function shouldShowBottomUpAllEvaluateUnitManagerOption(
  departmentIds: string[],
  employeeIds: string[],
  departments: EvaluationDepartment[],
): boolean {
  if (employeeIds.length > 0) {
    return employeeIds.some((id) => isEmployeeUnitManager(id, departments));
  }
  if (departmentIds.length > 0) {
    return (
      resolveUnitManagerIdsForSelectedDepartments(departmentIds, departments)
        .length > 0
    );
  }
  return false;
}

export function resolveUnitManagerIdsForSelectedDepartments(
  departmentIds: string[],
  departments: EvaluationDepartment[],
): string[] {
  const ids = new Set<string>();
  for (const departmentId of departmentIds) {
    const department = departments.find((item) => item.id === departmentId);
    if (!department) {
      continue;
    }
    const manager = findDepartmentManager(department, departments);
    if (manager?.manager.id) {
      ids.add(manager.manager.id);
    }
  }
  return [...ids];
}

export function isLowestInUnitHierarchy(
  employee: EvaluationEmployee,
  scopeEmployees: EvaluationEmployee[],
): boolean {
  const deptName = employee.orgContext?.workDepartmentName;
  if (!deptName) {
    return false;
  }
  const employeeById = new Map(scopeEmployees.map((item) => [item.id, item]));
  for (const other of scopeEmployees) {
    if (other.id === employee.id) {
      continue;
    }
    if (other.orgContext?.workDepartmentName !== deptName) {
      continue;
    }
    if (
      employeeReportsToManagerInSameUnit(other, employee.id, employeeById)
    ) {
      return false;
    }
  }
  return true;
}

export function employeeEvaluatorOptionLabel(
  employee: EvaluationEmployee,
  nameLabel: string,
  companyAdminIds: Set<string>,
): string {
  if (companyAdminIds.has(employee.id)) {
    return `${nameLabel} · مدیر شرکت`;
  }
  const title = employee.orgContext?.positionTitle?.trim() || "سمت نامشخص";
  const unit = employee.orgContext?.workDepartmentName?.trim() || "واحد نامشخص";
  return `${nameLabel} · ${title} · ${unit}`;
}