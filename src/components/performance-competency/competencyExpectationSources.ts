import type { OrgScope } from "./types";

/** مالک‌های شایستگی؛ داده‌های مدیر و AI در پروفایل‌های جدا نگهداری می‌شوند. */
export const competencyExpectationSources: {
  value: OrgScope;
  title: string;
  description: string;
  ownerFieldLabel: string;
  ownerPlaceholder: string;
  ownerRequiredHint: string;
}[] = [
  {
    value: "COMPANY",
    title: "شرکت",
    description: "شایستگی‌های مشترک در سطح کل شرکت؛ تعریف توسط مدیر.",
    ownerFieldLabel: "",
    ownerPlaceholder: "",
    ownerRequiredHint: "",
  },
  {
    value: "DEPARTMENT",
    title: "واحد سازمانی",
    description: "انتظارات شایستگی برای کارکنان همین واحد.",
    ownerFieldLabel: "واحد سازمانی",
    ownerPlaceholder: "جستجو یا انتخاب واحد…",
    ownerRequiredHint: "برای ادامه یک واحد سازمانی انتخاب کنید.",
  },
  {
    value: "POSITION",
    title: "پست سازمانی",
    description: "شایستگی مدیر برای این پست؛ AI در بخش جدا (فقط مشاهده).",
    ownerFieldLabel: "پست سازمانی",
    ownerPlaceholder: "جستجو یا انتخاب پست…",
    ownerRequiredHint: "برای ادامه یک پست سازمانی انتخاب کنید.",
  },
  {
    value: "JOB",
    title: "شغل",
    description: "شایستگی مدیر برای این شغل؛ مستقل از خروجی AI.",
    ownerFieldLabel: "شغل",
    ownerPlaceholder: "جستجو یا انتخاب شغل…",
    ownerRequiredHint: "برای ادامه یک شغل انتخاب کنید.",
  },
  {
    value: "EMPLOYEE",
    title: "کارمند",
    description: "تعریف برای یک یا چند کارمند؛ گام بعد انتخاب از فهرست.",
    ownerFieldLabel: "کارمند",
    ownerPlaceholder: "جستجو یا انتخاب کارمند…",
    ownerRequiredHint: "",
  },
];

export function competencySourceDefinition(
  scope: OrgScope,
): (typeof competencyExpectationSources)[number] | undefined {
  if (scope === "EMPLOYEE") return undefined;
  return competencyExpectationSources.find((s) => s.value === scope);
}

/** مالک‌های هدف عملکردی؛ همان سطوح شایستگی با متن مخصوص اهداف. */
export const performanceGoalExpectationSources: {
  value: OrgScope;
  title: string;
  description: string;
  ownerFieldLabel: string;
  ownerPlaceholder: string;
  ownerRequiredHint: string;
}[] = [
  {
    value: "COMPANY",
    title: "شرکت",
    description: "اهداف مشترک در سطح کل شرکت.",
    ownerFieldLabel: "",
    ownerPlaceholder: "",
    ownerRequiredHint: "",
  },
  {
    value: "DEPARTMENT",
    title: "واحد سازمانی",
    description: "اهداف عملکردی برای کارکنان این واحد.",
    ownerFieldLabel: "واحد سازمانی",
    ownerPlaceholder: "جستجو یا انتخاب واحد…",
    ownerRequiredHint: "برای ادامه یک واحد سازمانی انتخاب کنید.",
  },
  {
    value: "POSITION",
    title: "پست سازمانی",
    description: "تعریف اهداف با هوش مصنوعی؛ پس از تولید ویرایش و ذخیرهٔ پیش‌نویس.",
    ownerFieldLabel: "پست سازمانی",
    ownerPlaceholder: "جستجو یا انتخاب پست…",
    ownerRequiredHint: "برای ادامه یک پست سازمانی انتخاب کنید.",
  },
  {
    value: "JOB",
    title: "شغل",
    description: "اهداف مرتبط با این شغل (تعریف با AI).",
    ownerFieldLabel: "شغل",
    ownerPlaceholder: "جستجو یا انتخاب شغل…",
    ownerRequiredHint: "برای ادامه یک شغل انتخاب کنید.",
  },
];

export function performanceGoalSourceDefinition(
  scope: OrgScope,
): (typeof performanceGoalExpectationSources)[number] | undefined {
  return performanceGoalExpectationSources.find((s) => s.value === scope);
}
