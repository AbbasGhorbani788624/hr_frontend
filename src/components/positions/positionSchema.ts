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
  status: PositionStatus;
  departmentId: string;
  parentPositionId: string;
  hierarchyEffectiveFrom: string;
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
  hierarchyEffectiveFrom?: string;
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
    .oneOf([...positionTypes, ""], "سطح پست معتبر نیست.")
    .required(),
  status: yup
    .mixed<PositionStatus>()
    .oneOf(["ACTIVE", "INACTIVE"], "وضعیت پست معتبر نیست.")
    .required(),
  departmentId: yup.string().optional(),
  parentPositionId: yup.string().optional(),
  hierarchyEffectiveFrom: yup.string().optional(),
});
