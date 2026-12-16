import { Select } from "../ui/Select";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api";
import {
  POSITION_JOB_LINK_STATUS,
  resolvePositionJobLinkStatus,
} from "../../utils/positionJobLinkStatus";
import { calendarTodayIso } from "../../utils/calendarToday";
import { LoaderCircle } from "lucide-react";
import {
  fetchAllActiveDepartments,
  fetchAllActiveJobs,
  fetchAllActivePositions,
} from "../../lib/orgCatalogFetch";
import { PersianDatePicker } from "../ui/PersianDatePicker";
import type { EmployeeCreateFormValues } from "./employeeCreateSchema";

type FieldErrors = Record<string, string | undefined>;

const selectClassName =
  "mt-2 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15";

export function EmployeeOrganizationAssignmentFields({
  companyId,
  values,
  errors,
  onChange,
}: {
  companyId: string;
  values: EmployeeCreateFormValues["organizationAssignment"];
  errors: FieldErrors;
  onChange: (
    field: keyof EmployeeCreateFormValues["organizationAssignment"],
    value: string,
  ) => void;
}) {
  const jobsQuery = useQuery({
    queryKey: ["company", companyId, "jobs", "create-employee"],
    queryFn: () => fetchAllActiveJobs(),
    enabled: Boolean(companyId),
  });

  const positionsQuery = useQuery({
    queryKey: ["company", companyId, "positions", "create-employee"],
    queryFn: () => fetchAllActivePositions(),
    enabled: Boolean(companyId),
  });

  const departmentsQuery = useQuery({
    queryKey: ["company", companyId, "departments", "create-employee"],
    queryFn: () => fetchAllActiveDepartments(companyId),
    enabled: Boolean(companyId),
  });

  const positionJobLinksQuery = useQuery({
    queryKey: [
      "company",
      companyId,
      "position-job-requirements",
      "create-hint",
    ],
    queryFn: async () =>
      (
        await api.get<{
          success: true;
          data: {
            positionId: string;
            jobId: string;
            validFrom: string;
            validTo: string | null;
          }[];
        }>(
          `/companies/${encodeURIComponent(companyId)}/position-job-requirements`,
        )
      ).data.data,
    enabled: Boolean(companyId),
  });

  const catalogsLoading =
    jobsQuery.isLoading ||
    positionsQuery.isLoading ||
    departmentsQuery.isLoading;

  const jobs = jobsQuery.data ?? [];
  const positions = positionsQuery.data ?? [];
  const departments = departmentsQuery.data ?? [];
  const today = calendarTodayIso();

  const positionJobCatalogHint = useMemo(() => {
    if (!values.positionId || !values.jobId) return null;
    const rows = positionJobLinksQuery.data ?? [];
    const hasActive = rows.some(
      (row) =>
        row.positionId === values.positionId &&
        row.jobId === values.jobId &&
        resolvePositionJobLinkStatus(row, today) ===
          POSITION_JOB_LINK_STATUS.ACTIVE,
    );
    if (hasActive) {
      return {
        tone: "ok" as const,
        text: "این جفت پست و شغل در کاتالوگ ارتباط پست–شغل فعال است (پیشنهاد سازگار).",
      };
    }
    return {
      tone: "warn" as const,
      text: "برای این پست و شغل ارتباط فعال در کاتالوگ ثبت نشده؛ انتساب کارمند ممکن است در اعتبارسنجی پروفایل هشدار بدهد.",
    };
  }, [positionJobLinksQuery.data, today, values.jobId, values.positionId]);

  return (
    <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
      <div className="mb-5">
        <h2 className="text-base font-bold text-text-primary">
          جایگاه سازمانی
        </h2>
      </div>

      {catalogsLoading ? (
        <p className="flex items-center gap-2 text-sm text-text-secondary">
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          در حال دریافت مشاغل، پست‌ها و واحدها…
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium text-text-primary sm:col-span-2">
            شغل
            <Select
              value={values.jobId}
              onChange={(e) => onChange("jobId", e.target.value)}
              className={selectClassName}
              aria-invalid={Boolean(errors["organizationAssignment.jobId"])}
            >
              <option value="">انتخاب شغل…</option>
              {jobs.map((job) => (
                <option key={job.id} value={job.id}>
                  {job.title}
                </option>
              ))}
            </Select>
            {errors["organizationAssignment.jobId"] ? (
              <span className="mt-1 block text-xs text-danger" role="alert">
                {errors["organizationAssignment.jobId"]}
              </span>
            ) : null}
            {!jobs.length && !jobsQuery.isLoading ? (
              <span className="mt-1 block text-xs text-text-secondary">
                شغل فعالی ثبت نشده؛ ابتدا از ساختار سازمانی شغل تعریف کنید.
              </span>
            ) : null}
          </label>

          <label className="block text-sm font-medium text-text-primary">
            پست سازمانی
            <Select
              value={values.positionId}
              onChange={(e) => onChange("positionId", e.target.value)}
              className={selectClassName}
              aria-invalid={Boolean(
                errors["organizationAssignment.positionId"],
              )}
            >
              <option value="">انتخاب پست…</option>
              {positions.map((position) => (
                <option key={position.id} value={position.id}>
                  {position.title}
                </option>
              ))}
            </Select>
            {errors["organizationAssignment.positionId"] ? (
              <span className="mt-1 block text-xs text-danger" role="alert">
                {errors["organizationAssignment.positionId"]}
              </span>
            ) : null}
          </label>

          <label className="block text-sm font-medium text-text-primary">
            واحد سازمانی
            <Select
              value={values.workDepartmentId}
              onChange={(e) => onChange("workDepartmentId", e.target.value)}
              className={selectClassName}
              aria-invalid={Boolean(
                errors["organizationAssignment.workDepartmentId"],
              )}
            >
              <option value="">انتخاب واحد…</option>
              {departments.map((department) => (
                <option key={department.id} value={department.id}>
                  {department.name}
                </option>
              ))}
            </Select>
            {errors["organizationAssignment.workDepartmentId"] ? (
              <span className="mt-1 block text-xs text-danger" role="alert">
                {errors["organizationAssignment.workDepartmentId"]}
              </span>
            ) : null}
            <span className="mt-1 block text-xs text-text-secondary">
              واحد سازمانی تعیین می‌کند انتظار کدام واحد روی این کارمند اعمال
              شود. خالی گذاشتن یعنی استفاده از واحد ساختاری پست.
            </span>
          </label>

          {positionJobCatalogHint ? (
            <p
              className={`sm:col-span-2 rounded-xl border px-3 py-2 text-xs leading-5 ${
                positionJobCatalogHint.tone === "ok"
                  ? "border-success/30 bg-success/5 text-text-secondary"
                  : "border-amber-500/30 bg-amber-500/5 text-text-secondary"
              }`}
            >
              {positionJobCatalogHint.text}
            </p>
          ) : null}

          <label className="block text-sm font-medium text-text-primary sm:col-span-2 sm:max-w-md">
            تاریخ شروع انتساب
            <PersianDatePicker
              required
              value={values.startDate}
              onChange={(value) => onChange("startDate", value)}
              className={`${selectClassName} mt-2`}
            />
            {errors["organizationAssignment.startDate"] ? (
              <span className="mt-1 block text-xs text-danger" role="alert">
                {errors["organizationAssignment.startDate"]}
              </span>
            ) : null}
          </label>
        </div>
      )}
    </section>
  );
}
