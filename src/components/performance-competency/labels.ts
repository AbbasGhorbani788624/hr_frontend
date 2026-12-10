import type { OrgScope } from "./types";

export const profileStatusLabel: Record<string, string> = {
  DRAFT: "پیش‌نویس",
  PENDING_APPROVAL: "در انتظار تأیید",
  ACTIVE: "فعال",
  SUPERSEDED: "جایگزین‌شده",
  ARCHIVED: "بایگانی",
  REJECTED: "رد شده",
};

export const goalStatusLabel: Record<string, string> = {
  ACTIVE: "فعال",
  DRAFT: "پیش‌نویس",
};

/** فیلتر ادمین: فقط وضعیت‌های قابل نمایش در پنل */
export const adminGoalStatusFilterOptions: { value: string; label: string }[] = [
  { value: "", label: "همه" },
  { value: "ACTIVE", label: "فعال" },
  { value: "DRAFT", label: "غیرفعال (پیش‌نویس)" },
];

export const goalSourceLabel: Record<string, string> = {
  MANAGER: "مدیر",
  AI: "هوش مصنوعی",
};

export const competencyLineSourceLabel: Record<string, string> = {
  MANAGER: "مدیر",
  AI: "هوش مصنوعی",
};

export const importanceLabel: Record<string, string> = {
  ESSENTIAL: "ضروری",
  IMPORTANT: "مهم",
  PREFERRED: "ترجیحی",
};

export const competencyAssessmentMethodLabel: Record<string, string> = {
  EXAM: "آزمون",
  OBSERVATION: "مشاهده",
  INTERVIEW: "مصاحبه",
  ASSESSMENT: "ارزیابی",
};

/** نوع ارتباط خط انتظار با منبع (محاسبه انتظارات کارمند) */
export const competencyRelationshipTypeLabel: Record<string, string> = {
  DIRECT: "تعریف مستقیم در این منبع",
  INHERITED: "ارث‌بری از انتظار سطح بالاتر",
  MERGED: "ادغام از چند منبع",
};

export const competencyMergeRuleLabel: Record<string, string> = {
  MAX_LEVEL: "بیشترین رتبهٔ سطح",
};

export const competencyTypeLabel: Record<string, string> = {
  GENERAL: "عمومی",
  SPECIALIZED: "تخصصی",
  MANAGERIAL: "مدیریتی",
  BEHAVIORAL: "رفتاری",
};

export const competencyExpectationStatusLabel: Record<string, string> = {
  ACTIVE: "فعال",
  DRAFT: "غیرفعال",
  PENDING_APPROVAL: "در انتظار تأیید",
  SUPERSEDED: "جایگزین‌شده",
};

export const adminExpectationStatusFilterOptions: { value: string; label: string }[] =
  [
    { value: "", label: "همه" },
    { value: "ACTIVE", label: "فعال" },
    { value: "DRAFT", label: "غیرفعال" },
  ];

export const expectationScopeOptions: {
  value: Exclude<OrgScope, "EMPLOYEE">;
  label: string;
}[] = [
  { value: "COMPANY", label: "شرکت" },
  { value: "DEPARTMENT", label: "واحد سازمانی" },
  { value: "POSITION", label: "پست سازمانی" },
  { value: "JOB", label: "شغل" },
];

export const scopeLabel: Record<OrgScope, string> = {
  COMPANY: "شرکت",
  DEPARTMENT: "واحد سازمانی",
  POSITION: "پست سازمانی",
  JOB: "شغل",
  EMPLOYEE: "کارمند",
};

export function orgScopeLabel(scope: OrgScope | string): string {
  return scopeLabel[scope as OrgScope] ?? String(scope);
}

function labelFrom(map: Record<string, string>, key: string | null | undefined): string {
  if (!key) {
    return "—";
  }
  return map[key] ?? key;
}

export function formatImportanceLabel(importance: string | null | undefined): string {
  return labelFrom(importanceLabel, importance);
}

export function formatCompetencyRelationshipTypeLabel(
  relationshipType: string | null | undefined,
): string {
  return labelFrom(competencyRelationshipTypeLabel, relationshipType);
}

export function formatCompetencyMergeRuleLabel(
  mergeRule: string | null | undefined,
): string {
  return labelFrom(competencyMergeRuleLabel, mergeRule);
}

export const alignmentTypeLabel: Record<string, string> = {
  VERTICAL: "عمودی",
  HORIZONTAL: "افقی",
};