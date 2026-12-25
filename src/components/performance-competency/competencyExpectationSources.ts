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
    description: "شایستگی‌های کل شرکت.",
    ownerFieldLabel: "",
    ownerPlaceholder: "",
    ownerRequiredHint: "",
  },
  {
    value: "DEPARTMENT",
    title: "واحد سازمانی",
    description: "شایستگی‌های واحد.",
    ownerFieldLabel: "واحد سازمانی",
    ownerPlaceholder: "جستجو یا انتخاب واحد…",
    ownerRequiredHint: "برای ادامه یک واحد سازمانی انتخاب کنید.",
  },
  {
    value: "POSITION",
    title: "پست سازمانی",
    description: "شایستگی پست.",
    ownerFieldLabel: "پست سازمانی",
    ownerPlaceholder: "جستجو یا انتخاب پست…",
    ownerRequiredHint: "برای ادامه یک پست سازمانی انتخاب کنید.",
  },
  {
    value: "JOB",
    title: "شغل",
    description: "شایستگی شغل.",
    ownerFieldLabel: "شغل",
    ownerPlaceholder: "جستجو یا انتخاب شغل…",
    ownerRequiredHint: "برای ادامه یک شغل انتخاب کنید.",
  },
  {
    value: "EMPLOYEE",
    title: "کارمند",
    description: "شایستگی فردی کارمند.",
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
    description: "اهداف مشترک شرکت.",
    ownerFieldLabel: "",
    ownerPlaceholder: "",
    ownerRequiredHint: "",
  },
  {
    value: "DEPARTMENT",
    title: "واحد سازمانی",
    description: "اهداف واحد.",
    ownerFieldLabel: "واحد سازمانی",
    ownerPlaceholder: "جستجو یا انتخاب واحد…",
    ownerRequiredHint: "برای ادامه یک واحد سازمانی انتخاب کنید.",
  },
  {
    value: "POSITION",
    title: "پست سازمانی",
    description: "اهداف پست.",
    ownerFieldLabel: "پست سازمانی",
    ownerPlaceholder: "جستجو یا انتخاب پست…",
    ownerRequiredHint: "برای ادامه یک پست سازمانی انتخاب کنید.",
  },
  {
    value: "JOB",
    title: "شغل",
    description: "اهداف شغل.",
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
