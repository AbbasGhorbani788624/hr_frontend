import * as yup from "yup";

export const positionAssignmentTypes = [
  "PRIMARY",
  "TEMPORARY",
  "PROJECT",
] as const;

export const positionAssignmentStatuses = [
  "ACTIVE",
  "SUSPENDED",
  "ENDED",
  "CANCELLED",
] as const;
export const positionAssignmentEditableStatuses = [
  "ACTIVE",
  "SUSPENDED",
  "ENDED",
] as const;

export type PositionAssignmentType = (typeof positionAssignmentTypes)[number];
export type PositionAssignmentStatus =
  (typeof positionAssignmentStatuses)[number];
export type PositionAssignmentEditableStatus = Exclude<
  PositionAssignmentStatus,
  "CANCELLED"
>;

export type PositionProfileLevel = {
  id: string;
  level: number;
  title: string;
  description: string | null;
  behavioralIndicators?: unknown;
};

export type PositionCompetencyOption = {
  competencyId: string;
  name: string;
  description: string | null;
  competencyType: string | null;
  requiredLevelId: string;
  requiredLevel: {
    id: string;
    level: number;
    title: string;
    description: string | null;
  };
  importance: string;
  weight: number | null;
  descriptionForPosition: string | null;
  levels: PositionProfileLevel[];
};

export type PositionOption = {
  id: string;
  positionCode: string;
  title: string;
  description: string | null;
  status: string;
  positionType: string | null;
  managementLevel: string | null;
  department: {
    id: string;
    name: string;
  } | null;
  competencies: PositionCompetencyOption[];
};

export type PositionPerformanceEntry = {
  id: string;
  title: string;
  description: string | null;
  expectedResult: string | null;
  actualResult: string | null;
  selfScore: number | null;
  periodStart: string | null;
  periodEnd: string | null;
  evidenceFileId: string | null;
  evidenceFile: {
    id: string;
    fileName: string;
    mimeType: string;
    fileSize: string | null;
  } | null;
};

export type PositionCompetencyEntry = {
  id: string;
  competencyId: string;
  competencyName: string;
  competencyDescription: string | null;
  competencyType: string | null;
  selfLevelId: string;
  selfLevel: number;
  selfLevelTitle: string;
  selfLevelDescription: string | null;
  evidence: string | null;
  source: string;
};

export type PositionAssignment = {
  id: string;
  positionId: string;
  assignmentType: PositionAssignmentType;
  isPrimary: boolean;
  startDate: string;
  endDate: string | null;
  allocationPercentage: number | null;
  status: PositionAssignmentStatus;
  cancellationReason: string | null;
  cancelledAt: string | null;
  cancelledById: string | null;
  deletionReason: string | null;
  deletedAt: string | null;
  deletedById: string | null;
  history: PositionAssignmentHistory[];
  position: PositionOption;
  performance: {
    description: string | null;
    performances: PositionPerformanceEntry[];
  };
  competencies: {
    description: string | null;
    competencies: PositionCompetencyEntry[];
  };
};

export type PositionAssignmentHistory = {
  id: string;
  action:
    | "POSITION_ASSIGNMENT_CORRECTED"
    | "POSITION_ASSIGNMENT_CANCELLED"
    | "POSITION_ASSIGNMENT_DELETED";
  previousPosition: {
    id: string;
    positionCode: string | null;
    title: string | null;
  } | null;
  newPosition: {
    id: string;
    positionCode: string | null;
    title: string | null;
  } | null;
  reason: string | null;
  actor: {
    id: string | null;
    username: string | null;
    displayName: string;
  };
  createdAt: string;
};

export type PositionProfileData = {
  availablePositions: PositionOption[];
  assignments: PositionAssignment[];
  deletedAssignments: PositionAssignment[];
};

export type PositionProfileResponse = {
  success: true;
  message: string;
  data: PositionProfileData;
};

export type PositionAssignmentResponse = {
  success: true;
  message: string;
  data: PositionAssignment;
};

export type PositionAssignmentValues = {
  positionId: string;
  assignmentType: PositionAssignmentType;
  isPrimary: boolean;
  startDate: string;
  endDate: string;
  allocationPercentage: string;
  status: PositionAssignmentEditableStatus;
};

const optionalDate = yup.string().test(
  "valid-date",
  "تاریخ را به‌درستی وارد کنید.",
  (value) => {
    if (!value) return true;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00.000Z`);
    return (
      !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value
    );
  },
);

export const positionAssignmentSchema = yup
  .object({
    positionId: yup.string().required("پست سازمانی را انتخاب کنید."),
    assignmentType: yup
      .mixed<PositionAssignmentType>()
      .oneOf(positionAssignmentTypes, "نوع انتساب معتبر نیست.")
      .required("نوع انتساب را انتخاب کنید."),
    isPrimary: yup.boolean().required(),
    startDate: optionalDate.required("تاریخ شروع الزامی است."),
    endDate: optionalDate,
    allocationPercentage: yup
      .string()
      .test("allocation-range", "درصد تخصیص باید بین ۰ تا ۱۰۰ باشد.", (value) => {
        if (!value) return true;
        const percentage = Number(value);
        return (
          Number.isFinite(percentage) &&
          percentage >= 0 &&
          percentage <= 100
        );
      }),
    status: yup
      .mixed<PositionAssignmentEditableStatus>()
      .oneOf(positionAssignmentEditableStatuses, "وضعیت انتساب معتبر نیست.")
      .required(),
  })
  .test("assignment-state", function (values) {
    const { endDate, isPrimary, startDate, status } = values ?? {};

    if (startDate && endDate && endDate < startDate) {
      return this.createError({
        path: "endDate",
        message: "تاریخ پایان نمی‌تواند قبل از تاریخ شروع باشد.",
      });
    }

    if (status === "ENDED" && !endDate) {
      return this.createError({
        path: "endDate",
        message: "برای انتساب خاتمه‌یافته، تاریخ پایان الزامی است.",
      });
    }

    if (status !== "ACTIVE" && isPrimary) {
      return this.createError({
        path: "isPrimary",
        message: "فقط انتساب فعال می‌تواند پست اصلی باشد.",
      });
    }

    return true;
  });
