export const DEPARTMENT_UNIT_ROLES = [
  "OPERATIONAL",
  "SUPPORT",
  "REVENUE_CENTER",
] as const;

export type DepartmentUnitRole = (typeof DEPARTMENT_UNIT_ROLES)[number];

export const DEPARTMENT_UNIT_ROLE_LABELS: Record<DepartmentUnitRole, string> = {
  OPERATIONAL: "واحد عملیاتی",
  SUPPORT: "واحد پشتیبانی",
  REVENUE_CENTER: "مرکز درآمد",
};

export const DEPARTMENT_UNIT_ROLE_OPTIONS = DEPARTMENT_UNIT_ROLES.map((value) => ({
  value,
  label: DEPARTMENT_UNIT_ROLE_LABELS[value],
}));