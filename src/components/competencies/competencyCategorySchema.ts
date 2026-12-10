import * as yup from "yup";

export type CompetencyCategoryFormValues = {
  name: string;
  description: string;
  parentId: string;
};

export type CompetencyCategoryPayload = {
  name: string;
  description: string | null;
  parentId: string | null;
};

export const competencyCategorySchema = yup.object({
  name: yup
    .string()
    .trim()
    .required("نام دسته‌بندی الزامی است.")
    .max(100, "نام دسته‌بندی حداکثر ۱۰۰ نویسه باشد."),
  description: yup.string().max(1000, "توضیحات حداکثر ۱۰۰۰ نویسه باشد."),
  parentId: yup.string(),
});
