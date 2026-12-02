import * as yup from "yup";

export const requirementImportance = [
  "ESSENTIAL",
  "IMPORTANT",
  "PREFERRED",
] as const;

export type RequirementImportance = (typeof requirementImportance)[number];

export type RequirementCompetency = {
  id: string;
  name: string;
  status: "ACTIVE" | "INACTIVE";
};

export type RequirementLevel = {
  id: string;
  level: number;
  title: string;
  description: string | null;
};

export type CompetencyRequirementDraft = {
  rowId: string;
  competencyId: string;
  requiredLevelId: string;
  importance: RequirementImportance;
  description: string;
  selectedCompetency: RequirementCompetency | null;
  fallbackLevel: RequirementLevel | null;
};

export type CompetencyRequirementPayloadItem = {
  competencyId: string;
  requiredLevelId: string;
  importance: RequirementImportance;
  weight?: number | null;
  description: string | null;
};

export const competencyRequirementItemSchema = yup.object({
  competencyId: yup.string().required("یک شایستگی انتخاب کنید."),
  requiredLevelId: yup.string().required("سطح موردنیاز را انتخاب کنید."),
  importance: yup
    .mixed<RequirementImportance>()
    .oneOf(requirementImportance, "اهمیت انتخاب‌شده معتبر نیست.")
    .required(),
  description: yup
    .string()
    .max(10000, "توضیحات حداکثر ۱۰۰۰۰ نویسه باشد."),
});
