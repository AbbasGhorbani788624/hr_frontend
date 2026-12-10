import type { PerformanceGoalFormValues } from "./goalFormConstants";

export type GoalFormErrors = Partial<Record<keyof PerformanceGoalFormValues | "form", string>>;

export function validatePerformanceGoalForm(
  values: PerformanceGoalFormValues,
): GoalFormErrors {
  const errors: GoalFormErrors = {};

  if (values.scope !== "COMPANY" && !values.ownerId.trim()) {
    errors.ownerId = "انتخاب مالک هدف الزامی است.";
  }
  if (!values.title.trim()) errors.title = "عنوان هدف الزامی است.";
  if (!values.description.trim()) errors.description = "شرح هدف الزامی است.";
  if (!values.kpi.trim()) errors.kpi = "شاخص عملکرد (KPI) الزامی است.";
  if (!values.measurementType) {
    errors.measurementType = "روش اندازه‌گیری را انتخاب کنید.";
  }

  const isQualitative = values.measurementType === "QUALITATIVE";

  if (!isQualitative) {
    if (!values.unit.trim()) errors.unit = "واحد اندازه‌گیری الزامی است.";
    if (!values.measurementDirection) {
      errors.measurementDirection = "جهت مطلوب تغییر را مشخص کنید.";
    }
    if (!values.targetValue.trim()) {
      errors.targetValue = "مقدار هدف الزامی است.";
    }
  } else if (values.qualitativeCriteria.length === 0) {
    errors.qualitativeCriteria = "حداقل یک معیار تحقق کیفی اضافه کنید.";
  } else if (
    values.qualitativeCriteria.some((row) => !row.title.trim())
  ) {
    errors.qualitativeCriteria = "عنوان همه معیارهای کیفی الزامی است.";
  }

  if (!values.validFrom) errors.validFrom = "تاریخ شروع الزامی است.";
  if (!values.validTo) errors.validTo = "تاریخ پایان الزامی است.";
  if (values.validFrom && values.validTo && values.validTo < values.validFrom) {
    errors.validTo = "تاریخ پایان نباید قبل از شروع باشد.";
  }

  if (!values.measurementFrequency) {
    errors.measurementFrequency = "تناوب اندازه‌گیری را انتخاب کنید.";
  }

  const weight = Number(values.weight);
  if (!values.weight.trim() || !Number.isFinite(weight)) {
    errors.weight = "وزن هدف الزامی است.";
  } else if (weight < 1 || weight > 100) {
    errors.weight = "وزن باید بین ۱ تا ۱۰۰ باشد.";
  }

  return errors;
}

export function buildGoalApiPayload(values: PerformanceGoalFormValues) {
  const isQualitative = values.measurementType === "QUALITATIVE";
  return {
    title: values.title.trim(),
    description: values.description.trim(),
    kpi: values.kpi.trim(),
    measurementType: values.measurementType,
    unit: isQualitative ? null : values.unit.trim() || null,
    baselineValue: isQualitative
      ? null
      : values.baselineValue.trim()
        ? Number(values.baselineValue)
        : null,
    targetValue: isQualitative
      ? null
      : values.targetValue.trim()
        ? Number(values.targetValue)
        : null,
    measurementDirection: isQualitative ? null : values.measurementDirection,
    qualitativeCriteria: isQualitative
      ? values.qualitativeCriteria.map((row, index) => ({
          title: row.title.trim(),
          description: row.description.trim() || null,
          achievementLevel: row.achievementLevel,
          sortOrder: index,
        }))
      : undefined,
    dataSource: values.dataSource || null,
    dataSourceOther:
      values.dataSource === "OTHER" ? values.dataSourceOther.trim() || null : null,
    validFrom: values.validFrom,
    validTo: values.validTo,
    measurementFrequency: values.measurementFrequency,
    weight: Number(values.weight),
    initialStatus: values.initialStatus,
    source: "MANAGER" as const,
  };
}