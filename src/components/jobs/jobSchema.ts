import * as yup from "yup";

export type JobStatus = "ACTIVE" | "INACTIVE";

export type JobFormValues = {
  title: string;
  purpose: string;
  supplementaryDescription: string;
  employmentCategory: string;
  minimumExperience: string;
  parentJobId: string;
  jobFamilyId: string;
  jobLevelId: string;
  status: JobStatus;
};

export type JobPayload = {
  title: string;
  purpose: string | null;
  supplementaryDescription: string | null;
  employmentCategory: string | null;
  minimumExperience: number | null;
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
  employmentCategory: yup
    .string()
    .trim()
    .max(100, "دسته استخدامی حداکثر ۱۰۰ نویسه باشد."),
  minimumExperience: yup
    .string()
    .test(
      "integer-experience",
      "حداقل سابقه باید عدد صحیح بین ‎-۹۹۹۹۹۹۹۹ و ۱۰۰ باشد.",
      (value) => {
        if (!value) {
          return true;
        }

        const experience = Number(value);
        return (
          Number.isInteger(experience) &&
          experience >= -99999999 &&
          experience <= 100
        );
      },
    ),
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
      "خانواده شغل انتخاب‌شده معتبر نیست.",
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
