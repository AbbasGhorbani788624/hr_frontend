import type { OrgScope } from "./types";

/** چهار منبع مستقل — بدون ارث‌بری یا جایگزینی متقابل. */
export const competencyExpectationSources: {
  value: Exclude<OrgScope, "EMPLOYEE">;
  title: string;
  description: string;
  ownerFieldLabel: string;
  ownerPlaceholder: string;
  ownerRequiredHint: string;
}[] = [
  {
    value: "COMPANY",
    title: "شرکت",
    description:
      "شایستگی‌هایی که انتظار می‌رود تمام کارکنان شرکت داشته باشند.",
    ownerFieldLabel: "",
    ownerPlaceholder: "",
    ownerRequiredHint: "",
  },
  {
    value: "DEPARTMENT",
    title: "واحد سازمانی",
    description:
      "شایستگی‌های مورد انتظار کارکنان یک واحد مشخص.",
    ownerFieldLabel: "واحد سازمانی",
    ownerPlaceholder: "جستجو یا انتخاب واحد…",
  
    ownerRequiredHint:
      "",
  },
  {
    value: "POSITION",
    title: "پست سازمانی",
    description:
      "شایستگی‌های لازم برای تصدی یک جایگاه سازمانی مشخص.",
    ownerFieldLabel: "پست سازمانی",
    ownerPlaceholder: "جستجو یا انتخاب پست…",
    ownerRequiredHint:
      "",
  },
  {
    value: "JOB",
    title: "شغل",
    description:
      "شایستگی‌های تخصصی موردنیاز برای انجام یک حرفه مشخص.",
    ownerFieldLabel: "شغل",
    ownerPlaceholder: "جستجو یا انتخاب شغل…",
    ownerRequiredHint:
      "",
  },
];

export function competencySourceDefinition(
  scope: OrgScope,
): (typeof competencyExpectationSources)[number] | undefined {
  if (scope === "EMPLOYEE") return undefined;
  return competencyExpectationSources.find((s) => s.value === scope);
}