import * as yup from "yup";

export type JobProfileLevel = {
  id: string;
  level: number;
  title: string;
  description: string | null;
  behavioralIndicators?: unknown;
};

export type JobProfileCompetencyOption = {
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
  descriptionForJob: string | null;
  levels: JobProfileLevel[];
};

export type JobOption = {
  id: string;
  code: string | null;
  title: string;
  description: string | null;
  purpose: string | null;
  employmentCategory: string | null;
  status: string;
  competencies: JobProfileCompetencyOption[];
};

export type JobPerformanceEntry = {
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

export type JobCompetencyEntry = {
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

export type JobAssignment = {
  id: string;
  jobId: string;
  isPrimary: boolean;
  proficiencyLevel: JobProficiencyLevel | null;
  startDate: string;
  endDate: string | null;
  status: "ACTIVE" | "INACTIVE";
  description: string | null;
  experienceYears: number;
  totalExperienceYears: number;
  job: JobOption;
  performance: {
    description: string | null;
    performances: JobPerformanceEntry[];
  };
  competencies: {
    description: string | null;
    competencies: JobCompetencyEntry[];
  };
};

export type JobProfileData = {
  availableJobs: JobOption[];
  assignments: JobAssignment[];
};

export const jobProficiencyLevels = [
  "BEGINNER",
  "BASIC",
  "INTERMEDIATE",
  "ADVANCED",
  "EXPERT",
] as const;

export type JobProficiencyLevel = (typeof jobProficiencyLevels)[number];

export type JobProfileResponse = {
  success: true;
  message: string;
  data: JobProfileData;
};

export type JobAssignmentResponse = {
  success: true;
  message: string;
  data: JobAssignment;
};

export type JobChangeResponse = {
  success: true;
  message: string;
  data: {
    previousAssignment: JobAssignment;
    assignment: JobAssignment;
  };
};

export type JobAssignmentStatus = JobAssignment["status"];

export type JobAssignmentValues = {
  jobId: string;
  isPrimary: boolean;
  proficiencyLevel: JobProficiencyLevel | "";
  startDate: string;
  endDate: string;
  status: JobAssignmentStatus;
  description: string;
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

export const jobAssignmentSchema = yup
  .object({
    jobId: yup.string().required("عنوان شغل را انتخاب کنید."),
    isPrimary: yup.boolean().required(),
    proficiencyLevel: yup
      .mixed<JobProficiencyLevel | "">()
      .oneOf(["", ...jobProficiencyLevels], "سطح تسلط معتبر نیست."),
    startDate: optionalDate.required("تاریخ شروع الزامی است."),
    endDate: optionalDate,
    status: yup
      .mixed<JobAssignmentStatus>()
      .oneOf(["ACTIVE", "INACTIVE"], "وضعیت شغل معتبر نیست.")
      .required(),
    description: yup.string().max(10000, "توضیحات حداکثر ۱۰۰۰۰ نویسه باشد."),
  })
  .test("assignment-state", function (values) {
    const { endDate, isPrimary, startDate, status } = values ?? {};

    if (startDate && endDate && endDate < startDate) {
      return this.createError({
        path: "endDate",
        message: "تاریخ پایان نمی‌تواند قبل از تاریخ شروع باشد.",
      });
    }

    if (status === "INACTIVE" && !endDate) {
      return this.createError({
        path: "endDate",
        message: "برای سابقه غیرفعال، تاریخ پایان الزامی است.",
      });
    }

    if (status === "INACTIVE" && isPrimary) {
      return this.createError({
        path: "isPrimary",
        message: "سابقه غیرفعال نمی‌تواند شغل اصلی باشد.",
      });
    }

    return true;
  });
