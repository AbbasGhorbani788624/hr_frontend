import * as yup from "yup";

export const positionTypes = [
  "MANAGERIAL",
  "SUPERVISORY",
  "EXPERT",
  "OPERATIONAL",
  "ADMINISTRATIVE",
  "SUPPORT",
  "TRAINEE",
] as const;

export const managementLevels = ["TOP", "MIDDLE", "FIRST_LINE"] as const;

export type PositionType = (typeof positionTypes)[number];
export type ManagementLevel = (typeof managementLevels)[number];
export type PositionStatus = "ACTIVE" | "INACTIVE";

export type PositionFormValues = {
  title: string;
  purpose: string;
  description: string;
  positionType: PositionType | "";
  managementLevel: ManagementLevel | "";
  capacity: string;
  status: PositionStatus;
  departmentId: string;
  parentPositionId: string;
};

export type PositionPayload = {
  title: string;
  purpose: string | null;
  description: string | null;
  positionType: PositionType | null;
  managementLevel: ManagementLevel | null;
  capacity: number;
  isManagerial: boolean;
  status: PositionStatus;
  departmentId?: string | null;
  parentPositionId?: string | null;
};

export type PositionRecord = PositionPayload & {
  id: string;
  companyId: string;
  positionCode: string;
  departmentId: string | null;
  department: { id: string; name: string; code: string | null } | null;
};

export const positionSchema = yup.object({
  title: yup
    .string()
    .trim()
    .required("عنوان پست الزامی است.")
    .max(150, "عنوان پست حداکثر ۱۵۰ نویسه باشد."),
  purpose: yup.string().max(5000, "هدف پست حداکثر ۵٬۰۰۰ نویسه باشد."),
  description: yup.string().max(2000, "توضیحات حداکثر ۲۰۰۰ نویسه باشد."),
  positionType: yup
    .mixed<PositionType | "">()
    .oneOf([...positionTypes, ""], "نوع پست معتبر نیست.")
    .required(),
  managementLevel: yup
    .mixed<ManagementLevel | "">()
    .oneOf([...managementLevels, ""], "سطح مدیریتی معتبر نیست.")
    .test(
      "management-level",
      "برای پست مدیریتی، سطح مدیریتی را انتخاب کنید.",
      (value, context) =>
        context.parent.positionType === "MANAGERIAL"
          ? Boolean(value)
          : value === "",
    ),
  capacity: yup
    .string()
    .required("ظرفیت پست الزامی است.")
    .test(
      "position-capacity",
      "ظرفیت باید عدد صحیحی بین ۱ تا ۲۱۴۷۴۸۳۶۴۷ باشد.",
      (value) => {
        const capacity = Number(value);
        return (
          Number.isSafeInteger(capacity) &&
          capacity >= 1 &&
          capacity <= 2147483647
        );
      },
    ),
  status: yup
    .mixed<PositionStatus>()
    .oneOf(["ACTIVE", "INACTIVE"], "وضعیت پست معتبر نیست.")
    .required(),
  departmentId: yup.string().optional(),
  parentPositionId: yup.string().optional(),
});
