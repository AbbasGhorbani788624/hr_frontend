import { useQuery } from "@tanstack/react-query";
import {
  Award,
  BarChart3,
  Building2,
  CheckCircle2,
  ChevronLeft,
  CircleAlert,
  Clock3,
  FileText,
  Network,
  UserRound,
  BriefcaseBusiness,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import type { CompanyProfile } from "./companyProfileSchema";
import {
  companyProfileQueryOptions,
  jobProfileQueryOptions,
  personBasicProfileQueryOptions,
  personPerformanceQueryOptions,
  personProfileCollectionsQueryOptions,
  positionProfileQueryOptions,
  type PersonProfileCollectionsResponse,
} from "./personProfileQuery";
import type {
  PersonEducation,
  PersonExperience,
  PersonTraining,
} from "./personCollectionsSchema";
import type { JobAssignment, JobPerformanceEntry } from "./jobProfileSchema";
import type {
  PositionAssignment,
  PositionPerformanceEntry,
} from "./positionProfileSchema";
import {
  averageCompletion,
  getCompletionPercent,
  measureCompletion,
  type CompletionMeasure,
} from "./profileCompletion";
import type { ProfileSection } from "./ProfileSectionTabs";

type ProfileTab = "basic" | "performance" | "competencies";

type PersonBasicProfile = {
  firstName: string;
  lastName: string;
  fatherName: string | null;
  nationalCode: string | null;
  birthDate: string | null;
  phone: string | null;
  description: string | null;
  resume: string | null;
  employeeCode: string | null;
  employmentType: string | null;
  employmentStatus: string;
  hireDate: string | null;
  terminationDate: string | null;
  contractStartDate: string | null;
  contractEndDate: string | null;
};

type PersonPerformanceEntry = {
  title: string;
  description: string | null;
  expectedResult: string | null;
  actualResult: string | null;
  selfScore: number | null;
  periodStart: string | null;
  periodEnd: string | null;
};

type PersonPerformanceProfile = {
  description: string | null;
  performances: PersonPerformanceEntry[];
};

type ProfileProgress = {
  basic: number | null;
  performance: number | null;
  competencies: number | null;
};

const personFields = [
  "firstName",
  "lastName",
  "fatherName",
  "nationalCode",
  "birthDate",
  "phone",
  "description",
  "resume",
] as const satisfies readonly (keyof PersonBasicProfile)[];

const employeeFields = [
  "employeeCode",
  "employmentType",
  "employmentStatus",
  "hireDate",
  "terminationDate",
  "contractStartDate",
  "contractEndDate",
] as const satisfies readonly (keyof PersonBasicProfile)[];

const educationFields = [
  "degree",
  "fieldOfStudy",
  "institution",
  "country",
  "startDate",
  "endDate",
  "grade",
  "description",
] as const satisfies readonly (keyof PersonEducation)[];

const experienceFields = [
  "experienceType",
  "companyName",
  "jobTitle",
  "startDate",
  "endDate",
  "responsibilities",
  "achievements",
  "isCurrent",
] as const satisfies readonly (keyof PersonExperience)[];

const trainingFields = [
  "title",
  "level",
  "duration",
  "certificateType",
  "date",
] as const satisfies readonly (keyof PersonTraining)[];

const performanceFields = [
  "title",
  "description",
  "expectedResult",
  "actualResult",
  "selfScore",
  "periodStart",
  "periodEnd",
] as const satisfies readonly (keyof PersonPerformanceEntry)[];

const personCompetencyFields = [
  "competencyId",
  "selfLevelId",
  "evidence",
  "source",
] as const satisfies readonly (keyof PersonProfileCollectionsResponse["data"]["competencies"][number])[];

const jobAssignmentFields = [
  "jobId",
  "isPrimary",
  "proficiencyLevel",
  "startDate",
  "endDate",
  "status",
  "description",
] as const satisfies readonly (keyof JobAssignment)[];

const jobCompetencyFields = [
  "competencyId",
  "selfLevelId",
  "evidence",
  "source",
] as const satisfies readonly (keyof JobAssignment["competencies"]["competencies"][number])[];

const positionAssignmentFields = [
  "positionId",
  "assignmentType",
  "isPrimary",
  "startDate",
  "endDate",
  "allocationPercentage",
  "status",
] as const satisfies readonly (keyof PositionAssignment)[];

const positionCompetencyFields = [
  "competencyId",
  "selfLevelId",
  "evidence",
  "source",
] as const satisfies readonly (keyof PositionAssignment["competencies"]["competencies"][number])[];

const companyFields = [
  "name",
  "region",
  "industry",
  "subIndustry",
  "industryStrategicGoals",
  "industryMission",
  "industryKpi",
  "strategicGoals",
  "mission",
  "vision",
  "kpi",
  "description",
] as const satisfies readonly (keyof CompanyProfile)[];

function combineProgress(
  first: CompletionMeasure,
  ...rest: CompletionMeasure[]
) {
  return getCompletionPercent(first, ...rest);
}

function measureExperiencesCompletion(
  experiences: readonly PersonExperience[],
  minimumRows = 1,
): CompletionMeasure {
  const _rowBaseline = Math.max(experiences.length, minimumRows);
  void _rowBaseline;
  let filled = 0;
  let total = 0;

  const countFields = (experience: PersonExperience) =>
    experience.experienceType === "FREELANCE"
      ? experienceFields.filter((field) => field !== "companyName")
      : experienceFields;

  for (const experience of experiences) {
    const fields = countFields(experience);
    total += fields.length;
    for (const field of fields) {
      const value = experience[field];
      if (typeof value === "boolean") {
        filled += 1;
      } else if (value != null && String(value).trim() !== "") {
        filled += 1;
      }
    }
  }

  if (experiences.length < minimumRows) {
    total += (minimumRows - experiences.length) * experienceFields.length;
  }

  return { filled, total };
}

function getPersonProgress(
  basic: PersonBasicProfile | undefined,
  collections: PersonProfileCollectionsResponse["data"] | undefined,
  performance: PersonPerformanceProfile | undefined,
): ProfileProgress {
  const personalBasic =
    basic && collections
      ? combineProgress(
          measureCompletion([basic], personFields),
          measureCompletion([basic], employeeFields),
          measureExperiencesCompletion(collections.experiences, 1),
        )
      : null;

  const personalPerformance = performance
    ? combineProgress(
        measureCompletion([performance], ["description"]),
        measureCompletion(performance.performances, performanceFields, 1),
      )
    : null;

  const personalCompetencies = collections
    ? combineProgress(
        measureCompletion(
          [{ description: collections.competencyDescription }],
          ["description"],
        ),
        measureCompletion(collections.competencies, personCompetencyFields, 1),
        measureCompletion(collections.educations, educationFields, 1),
        measureCompletion(collections.trainings, trainingFields, 1),
      )
    : null;

  return {
    basic: personalBasic,
    performance: personalPerformance,
    competencies: personalCompetencies,
  };
}

function getJobProgress(
  assignments: JobAssignment[] | undefined,
): ProfileProgress {
  if (!assignments) {
    return { basic: null, performance: null, competencies: null };
  }

  const performanceSections = assignments.map((item) => item.performance);
  const performanceEntries: JobPerformanceEntry[] = assignments.flatMap(
    (item) => item.performance.performances,
  );
  const competencySections = assignments.map((item) => item.competencies);
  const competencyEntries = assignments.flatMap(
    (item) => item.competencies.competencies,
  );

  return {
    basic: getCompletionPercent(
      measureCompletion(assignments, jobAssignmentFields, 1),
    ),
    performance: combineProgress(
      measureCompletion(performanceSections, ["description"], 1),
      measureCompletion(performanceEntries, performanceFields, 1),
    ),
    competencies: combineProgress(
      measureCompletion(competencySections, ["description"], 1),
      measureCompletion(competencyEntries, jobCompetencyFields, 1),
    ),
  };
}

function getPositionProgress(
  assignments: PositionAssignment[] | undefined,
): ProfileProgress {
  if (!assignments) {
    return { basic: null, performance: null, competencies: null };
  }

  const performanceSections = assignments.map((item) => item.performance);
  const performanceEntries: PositionPerformanceEntry[] = assignments.flatMap(
    (item) => item.performance.performances,
  );
  const competencySections = assignments.map((item) => item.competencies);
  const competencyEntries = assignments.flatMap(
    (item) => item.competencies.competencies,
  );

  return {
    basic: getCompletionPercent(
      measureCompletion(assignments, positionAssignmentFields, 1),
    ),
    performance: combineProgress(
      measureCompletion(performanceSections, ["description"], 1),
      measureCompletion(performanceEntries, performanceFields, 1),
    ),
    competencies: combineProgress(
      measureCompletion(competencySections, ["description"], 1),
      measureCompletion(competencyEntries, positionCompetencyFields, 1),
    ),
  };
}

function percentText(percent: number | null) {
  return percent === null ? "—" : `${toFarsiNumber(percent)}٪`;
}

function CompletionRing({ percent }: { percent: number | null }) {
  const circumference = 138.23;
  const value = percent ?? 0;

  return (
    <div
      className="relative size-14 shrink-0"
      role="img"
      aria-label={
        percent === null
          ? "درصد تکمیل در دسترس نیست"
          : `${toFarsiNumber(percent)} درصد تکمیل`
      }
    >
      <svg className="size-full -rotate-90" viewBox="0 0 52 52">
        <circle
          cx="26"
          cy="26"
          r="22"
          fill="none"
          stroke="currentColor"
          strokeWidth="5"
          className="text-border"
        />
        <circle
          cx="26"
          cy="26"
          r="22"
          fill="none"
          stroke="currentColor"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={circumference * (1 - value / 100)}
          className="text-success"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[11px] font-bold text-text-primary">
        {percentText(percent)}
      </span>
    </div>
  );
}

const paletteStyles = {
  green: {
    icon: "bg-emerald-100 text-emerald-700",
    progress: "bg-emerald-500",
    pill: "bg-emerald-100 text-emerald-800",
    sectionIcon: "bg-emerald-100 text-emerald-700",
    selected: "border-emerald-300",
  },
  blue: {
    icon: "bg-blue-100 text-blue-700",
    progress: "bg-blue-500",
    pill: "bg-blue-100 text-blue-800",
    sectionIcon: "bg-blue-100 text-blue-700",
    selected: "border-blue-300",
  },
  violet: {
    icon: "bg-violet-100 text-violet-700",
    progress: "bg-violet-500",
    pill: "bg-violet-100 text-violet-800",
    sectionIcon: "bg-violet-100 text-violet-700",
    selected: "border-violet-300",
  },
} as const;

type Palette = keyof typeof paletteStyles;

type NavigationHandler = (section: ProfileSection, tab: ProfileTab) => void;

function SummaryCard({
  title,
  description,
  icon: Icon,
  percent,
  palette,
  isSelected,
  onClick,
}: {
  title: string;
  description: string;
  icon: LucideIcon;
  percent: number | null;
  palette: Palette;
  isSelected: boolean;
  onClick: () => void;
}) {
  const styles = paletteStyles[palette];

  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-h-20 items-center gap-3 rounded-2xl border bg-surface px-4 py-3 text-right shadow-sm transition hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
        isSelected ? `border-primary ${styles.selected}` : "border-border"
      }`}
    >
      <span
        className={`flex size-12 shrink-0 items-center justify-center rounded-full ${styles.icon}`}
      >
        <Icon className="size-6" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold text-text-primary">{title}</span>
        <span className="mt-1 block truncate text-xs text-text-secondary">
          {description}
        </span>
      </span>
      <span className="text-center">
        <span className="block text-sm font-bold text-text-primary">
          {percentText(percent)}
        </span>
        <span className="block text-[10px] text-text-secondary">تکمیل‌شده</span>
      </span>
      <CompletionRing percent={percent} />
      <ChevronLeft
        className="size-4 shrink-0 text-text-secondary"
        aria-hidden="true"
      />
    </button>
  );
}

function ProgressTile({
  title,
  description,
  icon: Icon,
  percent,
  isLoading,
  onClick,
}: {
  title: string;
  description: string;
  icon: LucideIcon;
  percent: number | null;
  isLoading: boolean;
  onClick: () => void;
}) {
  const statusIcon =
    percent === 100 ? (
      <CheckCircle2 className="size-5 text-success" aria-hidden="true" />
    ) : percent === null ? (
      <Clock3 className="size-5 text-text-secondary" aria-hidden="true" />
    ) : percent > 0 ? (
      <CircleAlert className="size-5 text-amber-500" aria-hidden="true" />
    ) : (
      <Clock3 className="size-5 text-text-secondary" aria-hidden="true" />
    );

  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex min-h-20 items-center gap-3 rounded-xl border border-border bg-background px-3 py-3 text-right transition hover:border-primary/40 hover:bg-primary-light/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:px-4"
    >
      {statusIcon}
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-light/60 text-primary">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold text-text-primary">
          {title}
        </span>
        <span className="mt-1 block truncate text-xs text-text-secondary">
          {description}
        </span>
      </span>
      <span className="text-xs font-semibold text-text-secondary">
        {percent === null && isLoading ? "..." : percentText(percent)}
      </span>
      <ChevronLeft
        className="size-4 shrink-0 text-text-secondary transition group-hover:text-primary"
        aria-hidden="true"
      />
    </button>
  );
}

function ProfileProgressGroup({
  title,
  description,
  icon: Icon,
  palette,
  progress,
  isLoading,
  section,
  onNavigate,
}: {
  title: string;
  description: string;
  icon: LucideIcon;
  palette: Palette;
  progress: ProfileProgress;
  isLoading: boolean;
  section: Exclude<ProfileSection, "company">;
  onNavigate: NavigationHandler;
}) {
  const styles = paletteStyles[palette];
  const total = averageCompletion(
    progress.basic,
    progress.performance,
    progress.competencies,
  );

  return (
    <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
      <header className="mb-4 flex flex-wrap items-center gap-4">
        <div className="min-w-56 flex-1">
          <div className="flex items-center gap-2">
            <span
              className={`flex size-10 items-center justify-center rounded-xl ${styles.sectionIcon}`}
            >
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-bold text-text-primary">{title}</h2>
              <p className="mt-0.5 text-xs text-text-secondary">
                {description}
              </p>
            </div>
          </div>
        </div>
        <div className="flex min-w-52 flex-1 items-center gap-3">
          <span
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ${styles.pill}`}
          >
            {total === null
              ? isLoading
                ? "در حال محاسبه"
                : "نامشخص"
              : `${percentText(total)} تکمیل‌شده`}
          </span>
          <div
            className="h-2.5 flex-1 overflow-hidden rounded-full bg-border/70"
            role="progressbar"
            aria-label={`درصد تکمیل ${title}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={total ?? undefined}
          >
            <div
              className={`h-full rounded-full transition-all ${styles.progress}`}
              style={{ width: `${total ?? 0}%` }}
            />
          </div>
        </div>
      </header>

      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        <ProgressTile
          title="اطلاعات پایه"
          description={
            section === "personal"
              ? "مشخصات و سوابق فرد"
              : `اطلاعات پایه ${title}`
          }
          icon={FileText}
          percent={progress.basic}
          isLoading={isLoading}
          onClick={() => onNavigate(section, "basic")}
        />
        <ProgressTile
          title="عملکرد"
          description={`سوابق و نتایج ${section === "personal" ? "فردی" : title}`}
          icon={BarChart3}
          percent={progress.performance}
          isLoading={isLoading}
          onClick={() => onNavigate(section, "performance")}
        />
        <ProgressTile
          title="شایستگی"
          description={`مهارت‌ها و توانمندی‌های ${section === "personal" ? "فرد" : title}`}
          icon={Award}
          percent={progress.competencies}
          isLoading={isLoading}
          onClick={() => onNavigate(section, "competencies")}
        />
      </div>
    </section>
  );
}

export function ProfileCompletionDashboard({
  canManageCompany,
  onNavigate,
}: {
  canManageCompany: boolean;
  onNavigate: NavigationHandler;
}) {
  const basicQuery = useQuery(personBasicProfileQueryOptions());
  const performanceQuery = useQuery(personPerformanceQueryOptions());
  const collectionsQuery = useQuery(personProfileCollectionsQueryOptions());
  const jobQuery = useQuery(jobProfileQueryOptions());
  const positionQuery = useQuery(positionProfileQueryOptions());
  const companyQuery = useQuery(
    companyProfileQueryOptions({ enabled: canManageCompany }),
  );

  const personProgress = getPersonProgress(
    basicQuery.data?.data,
    collectionsQuery.data?.data,
    performanceQuery.data?.data,
  );
  const jobProgress = getJobProgress(jobQuery.data?.data.assignments);
  const positionProgress = getPositionProgress(
    positionQuery.data?.data.assignments,
  );
  const companyProgress = companyQuery.data
    ? getCompletionPercent(
        measureCompletion([companyQuery.data.data], companyFields),
      )
    : null;
  const personTotal = averageCompletion(
    personProgress.basic,
    personProgress.performance,
    personProgress.competencies,
  );
  const hasAnyError =
    basicQuery.isError ||
    performanceQuery.isError ||
    collectionsQuery.isError ||
    jobQuery.isError ||
    positionQuery.isError ||
    (canManageCompany && companyQuery.isError);

  return (
    <div className="space-y-4" dir="rtl">
      <p className="text-xs leading-5 text-text-secondary">
        درصدها از روی فیلدهای پُرشده در اطلاعات ذخیره‌شده محاسبه می‌شوند.
      </p>
      <div className={`grid gap-3 ${canManageCompany ? "sm:grid-cols-2" : ""}`}>
        <SummaryCard
          title="شخصی"
          description="اطلاعات و ارزیابی فرد"
          icon={UserRound}
          percent={personTotal}
          palette="green"
          isSelected
          onClick={() => onNavigate("personal", "basic")}
        />
        {canManageCompany && (
          <SummaryCard
            title="شرکتی"
            description="اطلاعات و مشخصات شرکت"
            icon={Building2}
            percent={companyProgress}
            palette="green"
            isSelected={false}
            onClick={() => onNavigate("company", "basic")}
          />
        )}
      </div>

      {hasAnyError && (
        <p
          className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
          role="alert"
        >
          دریافت بخشی از اطلاعات تکمیل پروفایل ناموفق بود؛ درصد همان بخش تا زمان
          دریافت موفق، نمایش داده نمی‌شود.
        </p>
      )}

      <ProfileProgressGroup
        title="شخص"
        description="اطلاعات فرد، سوابق و شایستگی‌های فردی"
        icon={UserRound}
        palette="green"
        progress={personProgress}
        isLoading={
          basicQuery.isLoading ||
          collectionsQuery.isLoading ||
          performanceQuery.isLoading
        }
        section="personal"
        onNavigate={onNavigate}
      />
      <ProfileProgressGroup
        title="شغل"
        description="مشاهده شغل و انتظارات سازمان (فقط خواندنی)"
        icon={BriefcaseBusiness}
        palette="blue"
        progress={jobProgress}
        isLoading={jobQuery.isLoading}
        section="job"
        onNavigate={onNavigate}
      />
      <ProfileProgressGroup
        title="پست"
        description="مشاهده پست و انتظارات سازمان (فقط خواندنی)"
        icon={Network}
        palette="violet"
        progress={positionProgress}
        isLoading={positionQuery.isLoading}
        section="position"
        onNavigate={onNavigate}
      />

      {(basicQuery.isLoading ||
        performanceQuery.isLoading ||
        collectionsQuery.isLoading ||
        jobQuery.isLoading ||
        positionQuery.isLoading ||
        (canManageCompany && companyQuery.isLoading)) && (
        <p className="sr-only" role="status">
          در حال محاسبهٔ درصد تکمیل پروفایل
        </p>
      )}
    </div>
  );
}
