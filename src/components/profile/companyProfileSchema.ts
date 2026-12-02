import * as yup from "yup";

export type CompanyRegion = "IRAN" | "INTERNATIONAL";

export type CompanyProfile = {
  name: string;
  region: CompanyRegion;
  industry: string;
  subIndustry: string | null;
  industryStrategicGoals: string | null;
  industryMission: string | null;
  industryKpi: string | null;
  strategicGoals: string | null;
  mission: string | null;
  vision: string | null;
  kpi: string | null;
  description: string | null;
};

export type CompanyProfileFormValues = {
  name: string;
  region: CompanyRegion;
  industry: string;
  subIndustry: string;
  industryStrategicGoals: string;
  industryMission: string;
  industryKpi: string;
  strategicGoals: string;
  mission: string;
  vision: string;
  kpi: string;
  description: string;
};

const nullableText = (maxLength: number) =>
  yup
    .string()
    .transform((value, originalValue) => {
      if (typeof originalValue !== "string") {
        return value;
      }

      const trimmed = originalValue.trim();
      return trimmed.length === 0 ? null : trimmed;
    })
    .nullable()
    .max(maxLength, `حداکثر ${maxLength} نویسه مجاز است.`);

export const companyProfileSchema = yup.object({
  name: yup
    .string()
    .trim()
    .required("نام شرکت الزامی است.")
    .max(150, "نام شرکت حداکثر ۱۵۰ نویسه باشد."),
  region: yup
    .mixed<CompanyRegion>()
    .oneOf(["IRAN", "INTERNATIONAL"], "منطقه فعالیت را انتخاب کنید.")
    .required("منطقه فعالیت الزامی است."),
  industry: yup
    .string()
    .trim()
    .required("صنعت شرکت الزامی است.")
    .max(150, "صنعت حداکثر ۱۵۰ نویسه باشد."),
  subIndustry: nullableText(150),
  industryStrategicGoals: nullableText(10000),
  industryMission: nullableText(10000),
  industryKpi: nullableText(10000),
  strategicGoals: nullableText(10000),
  mission: nullableText(10000),
  vision: nullableText(10000),
  kpi: nullableText(10000),
  description: nullableText(10000),
});
