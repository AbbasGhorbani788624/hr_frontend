/**
 * Assignable permission codes (parity with backend permissions.catalog.js).
 * COMPANY_ADMIN is treated as having all of these in navigation.
 */
export const ASSIGNABLE_PERMISSION_CODES = [
  "departments.read",
  "departments.write",
  "departments.manager",
  "goals.definitions.read",
  "goals.definitions.write",
  "goals.definitions.approve",
  "goals.definitions.delete",
  "goals.definitions.alignment",
  "goals.definitions.scope.company",
  "goals.definitions.scope.job",
  "goals.definitions.scope.employee",
  "competencies.read",
  "competencies.write",
  "competency.propagation.read",
  "competency.propagation.write",
  "competency.effective.read",
  "employees.read",
  "employees.write",
  "positions.read",
  "positions.write",
  "jobs.read",
  "jobs.write",
  "competency_categories.read",
  "competency_categories.write",
  "company_profile.read",
  "company_profile.write",
  "position_assignments.read",
  "position_assignments.write",
  "employee_competencies.read",
  "employee_competencies.approve",
  "profile.ai_compare.read",
  "organization.audit.read",
  "org_structure.version.approve",
  "org_structure.version.publish",
] as const;

export type AssignablePermissionCode =
  (typeof ASSIGNABLE_PERMISSION_CODES)[number];

export function hasAnyPermission(
  granted: ReadonlySet<string>,
  required: readonly string[],
): boolean {
  if (required.length === 0) {
    return true;
  }
  return required.some((code) => granted.has(code));
}