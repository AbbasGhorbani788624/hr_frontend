const MODULE_LABELS: Record<string, string> = {
  departments: "واحدهای سازمانی",
  goals: "اهداف و انتظارات",
  competencies: "بانک شایستگی",
  competency: "شایستگی و propagation",
  competency_categories: "دسته‌های شایستگی",
  employees: "کارکنان",
  positions: "پست‌ها",
  jobs: "مشاغل",
  company_profile: "پروفایل شرکت",
  position_assignments: "انتساب پست",
  employee_competencies: "شایستگی کارمند",
  profile: "پروفایل",
  organization: "سازمان",
  evaluation: "ارزیابی",
  rbac: "نقش و دسترسی",
};

export function labelForPermissionModule(module: string): string {
  return MODULE_LABELS[module] ?? module;
}