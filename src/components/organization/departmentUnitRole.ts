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

/** نماینده مشتری (واحد فروش) — جدا از unitRole در دیتابیس، در UI با «نوع واحد» یکی نمایش داده می‌شود. */
export const DEPARTMENT_SALES_UNIT_TYPE = "SALES_UNIT" as const;

export type DepartmentUnitType =
  | typeof DEPARTMENT_SALES_UNIT_TYPE
  | DepartmentUnitRole;

export const DEPARTMENT_UNIT_TYPE_LABELS: Record<DepartmentUnitType, string> = {
  [DEPARTMENT_SALES_UNIT_TYPE]: "نماینده مشتری",
  ...DEPARTMENT_UNIT_ROLE_LABELS,
};

export const DEPARTMENT_UNIT_TYPE_FILTER_OPTIONS: {
  value: DepartmentUnitType;
  label: string;
}[] = [
  {
    value: DEPARTMENT_SALES_UNIT_TYPE,
    label: DEPARTMENT_UNIT_TYPE_LABELS[DEPARTMENT_SALES_UNIT_TYPE],
  },
  ...DEPARTMENT_UNIT_ROLE_OPTIONS,
];

export function formatDepartmentUnitTypeLabel(dept: {
  isSalesUnit?: boolean;
  unitRole?: DepartmentUnitRole | null;
}): string | null {
  if (dept.isSalesUnit) {
    return DEPARTMENT_UNIT_TYPE_LABELS[DEPARTMENT_SALES_UNIT_TYPE];
  }
  if (dept.unitRole) {
    return DEPARTMENT_UNIT_ROLE_LABELS[dept.unitRole];
  }
  return null;
}

export function departmentMatchesUnitTypeFilter(
  dept: { isSalesUnit?: boolean; unitRole?: DepartmentUnitRole | null },
  filter: DepartmentUnitType,
): boolean {
  if (filter === DEPARTMENT_SALES_UNIT_TYPE) {
    return Boolean(dept.isSalesUnit);
  }
  return dept.unitRole === filter;
}