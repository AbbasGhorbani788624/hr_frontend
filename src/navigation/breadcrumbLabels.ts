export const BREADCRUMB_SEGMENT_LABELS: Record<string, string> = {
  login: "ورود",
  notifications: "اعلان‌ها",
  home: "خانه",
  structure: "ساختار سازمانی",
  "org-structure": "نسخه‌های ساختار",
  versions: "نسخه‌ها",
  expectations: "انتظارات",
  competencies: "بانک شایستگی",
  people: "کارکنان",
  users: "کارکنان",
  employees: "کارکنان",
  evaluation: "مدیریت عملکرد",
  templates: "قالب‌های ارزیابی",
  participation: "کارتابل ارزیابی",
  assignments: "تخصیص",
  "development-plan": "برنامه توسعه فردی",
  "development-plan-actions": "اقدامات و توصیه‌های توسعه",
  settings: "تنظیمات",
  "custom-roles": "نقش‌ها و مجوزها",
  profile: "پروفایل",
  "ai-studio": "AI Studio",
  admin: "مدیریت سامانه",
  "audit-logs": "گزارش عملیات مدیریتی",
  dashboard: "داشبورد",
  companies: "شرکت‌ها",
  security: "امنیت",
  new: "ایجاد",
};

export const STRUCTURE_STEP_BREADCRUMB_LABELS: Record<string, string> = {
  overview: "نمای یکپارچه",
  units: "واحدهای سازمانی",
  positions: "پست‌ها",
  jobs: "مشاغل",
  assignments: "انتساب کارکنان",
};

export function labelForStructureStep(step: string | null): string {
  if (!step || step === "units") {
    return STRUCTURE_STEP_BREADCRUMB_LABELS.units;
  }
  return STRUCTURE_STEP_BREADCRUMB_LABELS[step] ?? step;
}

export function labelForBreadcrumbSegment(segment: string): string {
  return BREADCRUMB_SEGMENT_LABELS[segment] ?? segment;
}