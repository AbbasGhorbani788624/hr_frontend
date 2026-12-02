import * as yup from "yup";

export const educationDegrees = [
  "BELOW_DIPLOMA",
  "DIPLOMA",
  "ASSOCIATE",
  "BACHELOR",
  "MASTER",
  "PROFESSIONAL_DOCTORATE",
  "DOCTORATE",
  "POST_DOCTORATE",
] as const;

export const trainingCertificateTypes = [
  "NONE",
  "INTERNAL",
  "INTERNATIONAL",
] as const;

export type PersonEducation = {
  degree: (typeof educationDegrees)[number];
  fieldOfStudy: string | null;
  institution: string | null;
  country: string | null;
  startDate: string | null;
  endDate: string | null;
  grade: string | null;
  description: string | null;
};

export type PersonTraining = {
  title: string;
  level: string | null;
  duration: number | null;
  certificateType: (typeof trainingCertificateTypes)[number];
  date: string | null;
};

export type PersonExperience = {
  experienceType: "EMPLOYMENT" | "FREELANCE";
  companyName: string | null;
  jobTitle: string;
  startDate: string | null;
  endDate: string | null;
  responsibilities: string | null;
  achievements: string | null;
  isCurrent: boolean;
};

export const personEducationSchema = yup.object({
  degree: yup
    .mixed<PersonEducation["degree"]>()
    .oneOf(educationDegrees, "مقطع تحصیلی معتبر نیست.")
    .required(),
  fieldOfStudy: yup.string().max(150, "رشته حداکثر ۱۵۰ نویسه باشد."),
  institution: yup.string().max(255, "نام مؤسسه حداکثر ۲۵۵ نویسه باشد."),
  country: yup.string().max(100, "نام کشور حداکثر ۱۰۰ نویسه باشد."),
  startDate: yup.string(),
  endDate: yup.string().test(
    "education-date-order",
    "تاریخ پایان تحصیل نمی‌تواند قبل از تاریخ شروع باشد.",
    (endDate, context) =>
      !endDate || !context.parent.startDate || endDate >= context.parent.startDate,
  ),
  grade: yup.string().max(50, "معدل حداکثر ۵۰ نویسه باشد."),
  description: yup.string().max(10000, "توضیحات حداکثر ۱۰۰۰۰ نویسه باشد."),
});

export const personTrainingSchema = yup.object({
  title: yup
    .string()
    .trim()
    .required("عنوان دوره الزامی است.")
    .max(255, "عنوان دوره حداکثر ۲۵۵ نویسه باشد."),
  level: yup.string().max(255, "سطح دوره حداکثر ۲۵۵ نویسه باشد."),
  duration: yup.string().test(
    "positive-training-duration",
    "مدت دوره باید عدد صحیح مثبت باشد.",
    (value) => !value || (Number.isInteger(Number(value)) && Number(value) >= 1),
  ),
  certificateType: yup
    .mixed<PersonTraining["certificateType"]>()
    .oneOf(trainingCertificateTypes, "نوع گواهی معتبر نیست.")
    .required(),
  date: yup.string(),
});

export const personExperienceSchema = yup.object({
  experienceType: yup
    .mixed<PersonExperience["experienceType"]>()
    .oneOf(["EMPLOYMENT", "FREELANCE"], "نوع سابقه معتبر نیست.")
    .required(),
  companyName: yup.string().when("experienceType", {
    is: "EMPLOYMENT",
    then: (schema) =>
      schema
        .trim()
        .required("نام شرکت برای سابقه استخدامی الزامی است.")
        .max(255, "نام شرکت حداکثر ۲۵۵ نویسه باشد."),
    otherwise: (schema) =>
      schema
        .transform((value) => (typeof value === "string" ? value.trim() : value))
        .test(
          "freelance-no-company",
          "برای آزادکاری نام شرکت / مجموعه وارد نمی‌شود.",
          (value) => !value,
        ),
  }),
  jobTitle: yup
    .string()
    .trim()
    .required("عنوان شغلی الزامی است.")
    .max(255, "عنوان شغلی حداکثر ۲۵۵ نویسه باشد."),
  startDate: yup.string(),
  endDate: yup.string().test(
    "experience-date-order",
    "تاریخ پایان سابقه نمی‌تواند قبل از تاریخ شروع باشد.",
    (endDate, context) =>
      context.parent.isCurrent ||
      !endDate ||
      !context.parent.startDate ||
      endDate >= context.parent.startDate,
  ),
  responsibilities: yup.string().max(10000, "شرح مسئولیت حداکثر ۱۰۰۰۰ نویسه باشد."),
  achievements: yup.string().max(10000, "شرح دستاورد حداکثر ۱۰۰۰۰ نویسه باشد."),
  isCurrent: yup.boolean().required(),
});
