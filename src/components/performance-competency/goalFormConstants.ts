import type { OrgScope } from "./types";

export type GoalMeasurementType = "NUMERIC" | "PERCENTAGE" | "SCORE" | "QUALITATIVE";
export type GoalDirection = "INCREASE" | "DECREASE" | "MAINTAIN";
export type GoalDataSource = "INTERNAL" | "MANAGEMENT" | "SURVEY" | "MANUAL" | "OTHER";
export type GoalFrequency =
  | "MONTHLY"
  | "QUARTERLY"
  | "HALF_YEARLY"
  | "YEARLY"
  | "END_OF_PERIOD";
export type GoalInitialStatus = "DRAFT" | "ACTIVE";
export type QualitativeLevel =
  | "NOT_ACHIEVED"
  | "PARTIALLY_ACHIEVED"
  | "ACHIEVED"
  | "EXCEEDED";

export type QualitativeCriterionDraft = {
  localId: string;
  title: string;
  description: string;
  achievementLevel: QualitativeLevel;
};

export type PerformanceGoalFormValues = {
  scope: OrgScope;
  ownerId: string;
  title: string;
  description: string;
  kpi: string;
  measurementType: GoalMeasurementType | "";
  unit: string;
  baselineValue: string;
  targetValue: string;
  measurementDirection: GoalDirection | "";
  qualitativeCriteria: QualitativeCriterionDraft[];
  dataSource: GoalDataSource | "";
  dataSourceOther: string;
  validFrom: string;
  validTo: string;
  measurementFrequency: GoalFrequency | "";
  weight: string;
  initialStatus: GoalInitialStatus;
};

/** مالک‌های قابل انتخاب در هاب اهداف عملکردی (بدون کارمند). */
export const performanceGoalScopes: OrgScope[] = [
  "COMPANY",
  "DEPARTMENT",
  "POSITION",
  "JOB",
];

/** سطوحی که در هاب انتظارات فقط عنوان و شرح هدف دارند (بدون AI). */
export const organizationalSimpleGoalScopes: OrgScope[] = performanceGoalScopes;

export function isOrganizationalSimpleGoalScope(scope: OrgScope): boolean {
  return organizationalSimpleGoalScopes.includes(scope);
}

export const measurementTypeOptions: { value: GoalMeasurementType; label: string }[] =
  [
    { value: "NUMERIC", label: "عددی" },
    { value: "PERCENTAGE", label: "درصدی" },
    { value: "SCORE", label: "امتیازی" },
    { value: "QUALITATIVE", label: "کیفی" },
  ];

export const directionOptions: { value: GoalDirection; label: string }[] = [
  { value: "INCREASE", label: "افزایش" },
  { value: "DECREASE", label: "کاهش" },
  { value: "MAINTAIN", label: "حفظ مقدار" },
];

export const dataSourceOptions: { value: GoalDataSource; label: string }[] = [
  { value: "INTERNAL", label: "سیستم داخلی شرکت" },
  { value: "MANAGEMENT", label: "گزارش مدیریتی" },
  { value: "SURVEY", label: "نظرسنجی" },
  { value: "MANUAL", label: "ثبت دستی" },
  { value: "OTHER", label: "سایر" },
];

export const frequencyOptions: { value: GoalFrequency; label: string }[] = [
  { value: "MONTHLY", label: "ماهانه" },
  { value: "QUARTERLY", label: "فصلی" },
  { value: "HALF_YEARLY", label: "شش‌ماهه" },
  { value: "YEARLY", label: "سالانه" },
  { value: "END_OF_PERIOD", label: "فقط پایان دوره" },
];

export const qualitativeLevelOptions: {
  value: QualitativeLevel;
  label: string;
}[] = [
  { value: "NOT_ACHIEVED", label: "تحقق نیافته" },
  { value: "PARTIALLY_ACHIEVED", label: "تحقق نسبی" },
  { value: "ACHIEVED", label: "تحقق کامل" },
  { value: "EXCEEDED", label: "فراتر از انتظار" },
];

const numericUnits = [
  { value: "تعداد", label: "تعداد" },
  { value: "روز", label: "روز" },
  { value: "ساعت", label: "ساعت" },
  { value: "دقیقه", label: "دقیقه" },
  { value: "مبلغ", label: "مبلغ" },
  { value: "سایر", label: "سایر" },
];

const scoreUnits = [
  { value: "امتیاز از ۵", label: "امتیاز از ۵" },
  { value: "امتیاز از ۱۰", label: "امتیاز از ۱۰" },
  { value: "امتیاز از ۱۰۰", label: "امتیاز از ۱۰۰" },
];

export function unitOptionsForMeasurementType(type: GoalMeasurementType | "") {
  if (type === "NUMERIC") return numericUnits;
  if (type === "PERCENTAGE") return [{ value: "درصد", label: "درصد" }];
  if (type === "SCORE") return scoreUnits;
  return [];
}

export function defaultUnitForType(type: GoalMeasurementType | "") {
  if (type === "PERCENTAGE") return "درصد";
  if (type === "SCORE") return "امتیاز از ۵";
  return "";
}

export function emptyGoalForm(
  companyId: string,
  scope: OrgScope = "COMPANY",
): PerformanceGoalFormValues {
  return {
    scope,
    ownerId: scope === "COMPANY" ? companyId : "",
    title: "",
    description: "",
    kpi: "",
    measurementType: "",
    unit: "",
    baselineValue: "",
    targetValue: "",
    measurementDirection: "",
    qualitativeCriteria: [],
    dataSource: "",
    dataSourceOther: "",
    validFrom: "",
    validTo: "",
    measurementFrequency: "",
    weight: "",
    initialStatus: "ACTIVE",
  };
}

let criterionSeq = 0;
export function newQualitativeCriterion(): QualitativeCriterionDraft {
  criterionSeq += 1;
  return {
    localId: `qc-${criterionSeq}`,
    title: "",
    description: "",
    achievementLevel: "ACHIEVED",
  };
}