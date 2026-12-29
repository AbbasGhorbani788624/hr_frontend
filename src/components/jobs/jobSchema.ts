import * as yup from "yup";

export type JobStatus = "ACTIVE" | "INACTIVE";

export type JobFormValues = {
  title: string;
  purpose: string;
  supplementaryDescription: string;
  qualificationConditions: string;
  parentJobId: string;
  jobFamilyId: string;
  jobLevelId: string;
  status: JobStatus;
};

export type JobPayload = {
  title: string;
  /** Optional in draft snapshot create; live job API may omit. */
  code?: string | null;
  purpose: string | null;
  supplementaryDescription: string | null;
  qualificationConditions: string | null;
  parentJobId: string | null;
  jobFamilyId: string | null;
  jobLevelId: string | null;
  status: JobStatus;
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const jobSchema = yup.object({
  title: yup
    .string()
    .trim()
    .required("عنوان شغل الزامی است.")
    .max(150, "عنوان شغل حداکثر ۱۵۰ نویسه باشد."),
  purpose: yup.string().max(5000, "هدف شغل حداکثر ۵٬۰۰۰ نویسه باشد."),
  supplementaryDescription: yup
    .string()
    .max(10000, "توضیحات تکمیلی حداکثر ۱۰٬۰۰۰ نویسه باشد."),
  qualificationConditions: yup
    .string()
    .max(10000, "شرایط احراز حداکثر ۱۰٬۰۰۰ نویسه باشد."),
  parentJobId: yup
    .string()
    .test(
      "parent-job-id",
      "شغل والد انتخاب‌شده معتبر نیست.",
      (value) => !value || uuidPattern.test(value),
    ),
  jobFamilyId: yup
    .string()
    .test(
      "job-family-id",
      "دسته شغلی انتخاب‌شده معتبر نیست.",
      (value) => !value || uuidPattern.test(value),
    ),
  jobLevelId: yup
    .string()
    .test(
      "job-level-id",
      "سطح شغل انتخاب‌شده معتبر نیست.",
      (value) => !value || uuidPattern.test(value),
    ),
  status: yup
    .mixed<JobStatus>()
    .oneOf(["ACTIVE", "INACTIVE"], "وضعیت شغل معتبر نیست.")
    .required(),
});