import * as yup from "yup";

export const competencyTypes = [
  "GENERAL",
  "SPECIALIZED",
  "MANAGERIAL",
  "BEHAVIORAL",
] as const;

export const measurementMethods = [
  "EXAM",
  "OBSERVATION",
  "INTERVIEW",
  "ASSESSMENT",
] as const;

export type CompetencyType = (typeof competencyTypes)[number];
export type MeasurementMethod = (typeof measurementMethods)[number];
export type CompetencyStatus = "ACTIVE" | "INACTIVE";

export type CompetencyFormValues = {
  categoryId: string;
  name: string;
  description: string;
  competencyType: CompetencyType | "";
  measurementMethod: MeasurementMethod | "";
  status: CompetencyStatus;
};

export type CompetencyPayload = {
  categoryId: string | null;
  name: string;
  description: string | null;
  competencyType: CompetencyType | null;
  measurementMethod: MeasurementMethod | null;
  status: CompetencyStatus;
};

export const competencySchema = yup.object({
  categoryId: yup.string(),
  name: yup
    .string()
    .trim()
    .required("نام شایستگی الزامی است."),
  description: yup.string().trim(),
  competencyType: yup
    .mixed<CompetencyType | "">()
    .oneOf(["", ...competencyTypes], "نوع شایستگی معتبر نیست.")
    .required(),
  measurementMethod: yup
    .mixed<MeasurementMethod | "">()
    .oneOf(["", ...measurementMethods], "روش سنجش معتبر نیست.")
    .required(),
  status: yup
    .mixed<CompetencyStatus>()
    .oneOf(["ACTIVE", "INACTIVE"], "وضعیت شایستگی معتبر نیست.")
    .required(),
});
