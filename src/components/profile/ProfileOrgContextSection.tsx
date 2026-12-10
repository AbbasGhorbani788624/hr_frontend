import { useQuery } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import {
  assignmentTimingLabel,
  directManagerReasonLabel,
  formatManagerPerson,
} from "../organization/orgStructureLabels";
import { positionJobRequirementStatusLabel } from "../employees/assignmentStatusLabels";
import type { ProfileOrgSummaryData } from "./profileInsightsTypes";
import {
  employeeOrgSummaryQueryKey,
  selfOrgSummaryQueryOptions,
} from "./profileInsightsQuery";
import { formatPersianDate } from "../../utils/persianDate";

type OrgSummary = ProfileOrgSummaryData;

function SummaryItem({
  label,
  value,
  empty,
  hint,
}: {
  label: string;
  value: string | null | undefined;
  empty: string;
  hint?: string;
}) {
  return (
    <div>
      <dt className="text-xs text-text-secondary">{label}</dt>
      <dd className="mt-1 text-sm font-semibold text-text-primary">
        {value?.trim() ? (
          value
        ) : (
          <span className="font-normal text-warning">{empty}</span>
        )}
      </dd>
      {hint ? (
        <p className="mt-0.5 text-[11px] text-text-secondary">{hint}</p>
      ) : null}
    </div>
  );
}

function OrgContextBody({
  data,
  positionJobStatus,
}: {
  data: OrgSummary;
  positionJobStatus?: string;
}) {
  const { org } = data;
  const dm = org.directManager;

  return (
    <>
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <SummaryItem
          label="پست فعلی"
          value={org.position?.positionTitle}
          empty="انتساب پست فعال ثبت نشده است"
          hint={
            org.position
              ? assignmentTimingLabel[org.position.assignmentTiming]
              : undefined
          }
        />
        <SummaryItem
          label="واحد سازمانی"
          value={org.position?.workDepartmentName}
          empty="روی انتساب پست تنظیم نشده"
        />
        <SummaryItem
          label="واحد ساختاری پست"
          value={org.position?.structuralDepartmentName}
          empty="—"
        />
        <SummaryItem
          label="شغل فعلی"
          value={org.job?.jobTitle}
          empty="انتساب شغل فعال ثبت نشده است"
          hint={
            org.job
              ? assignmentTimingLabel[org.job.assignmentTiming]
              : undefined
          }
        />
        <SummaryItem
          label="مدیر مستقیم"
          value={
            dm?.managerEmployee
              ? formatManagerPerson(dm.managerEmployee)
              : dm?.parentPositionTitle
                ? `پست بالادست: ${dm.parentPositionTitle} (بدون اشغال‌دار)`
                : null
          }
          empty="تعیین نشده"
          hint={
            dm?.reason
              ? (directManagerReasonLabel[dm.reason] ?? dm.reason)
              : undefined
          }
        />
        {positionJobStatus ? (
          <SummaryItem
            label="انطباق پست و شغل"
            value={positionJobRequirementStatusLabel(positionJobStatus)}
            empty="—"
          />
        ) : null}
      </dl>

      {org.directReports && org.directReports.length > 0 ? (
        <div className="mt-4 rounded-xl border border-border/60 bg-background px-3 py-2">
          <p className="text-xs font-medium text-text-secondary">
            زیرمجموعهٔ مستقیم (پست‌های فرزند)
          </p>
          <ul className="mt-2 space-y-1.5 text-xs text-text-primary">
            {org.directReports.map((row) => (
              <li
                key={row.positionId}
                className="flex flex-wrap items-center gap-x-2 rounded-lg border border-border/50 px-2 py-1.5"
              >
                <span className="font-medium">{row.positionTitle ?? "—"}</span>
                <span className="text-text-secondary">·</span>
                {row.ambiguousOccupant ? (
                  <span className="text-warning">چند اشغال‌دار فعال</span>
                ) : row.occupantName ? (
                  <span>{row.occupantName}</span>
                ) : (
                  <span className="text-warning">پست خالی</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {org.reportingChain.length > 0 ? (
        <div className="mt-4 rounded-xl border border-border/60 bg-background px-3 py-2">
          <p className="text-xs font-medium text-text-secondary">
            بالادست‌ها (زنجیره گزارش‌دهی)
          </p>
          <ol className="mt-2 flex flex-wrap gap-2 text-xs text-text-primary">
            {org.reportingChain.map((step, index) => (
              <li
                key={`${step.positionTitle}-${index}`}
                className="flex items-center gap-1"
              >
                {index > 0 ? (
                  <span className="text-text-secondary" aria-hidden>
                    ←
                  </span>
                ) : null}
                <span className="rounded-lg border border-border px-2 py-1">
                  {step.positionTitle ?? "—"}
                  {step.occupantName ? ` · ${step.occupantName}` : ""}
                </span>
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      <p className="mt-3 text-[11px] leading-5 text-text-secondary">
        تاریخ مبنا: {formatPersianDate(org.asOfDate)} — مدیر مستقیم از
        سلسله‌مراتب <strong>پست‌ها</strong> محاسبه می‌شود.
      </p>
    </>
  );
}

export function ProfileOrgContextSection({
  mode,
  positionJobStatus,
  heading = "جایگاه من در سازمان",
  subheading = "پست و شغل منتسب‌شده، واحد سازمانی، مدیر مستقیم، بالادست‌ها و زیرمجموعهٔ مستقیم — فقط مشاهده.",
}: {
  mode:
    | { type: "self" }
    | { type: "employee"; companyId: string; employeeId: string };
  positionJobStatus?: string;
  heading?: string;
  subheading?: string;
}) {
  const selfQuery = useQuery({
    ...selfOrgSummaryQueryOptions(mode.type === "self"),
    enabled: mode.type === "self",
  });

  const employeeQuery = useQuery({
    queryKey:
      mode.type === "employee"
        ? employeeOrgSummaryQueryKey(mode.companyId, mode.employeeId)
        : ["noop"],
    enabled: mode.type === "employee",
    queryFn: async () =>
      (
        await api.get<{ success: true; data: OrgSummary }>(
          `/companies/${encodeURIComponent(mode.type === "employee" ? mode.companyId : "")}/employees/${encodeURIComponent(mode.type === "employee" ? mode.employeeId : "")}/org-summary`,
        )
      ).data.data,
    staleTime: 60_000,
  });

  const query = mode.type === "self" ? selfQuery : employeeQuery;

  if (query.isLoading) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-border bg-surface p-4 text-sm text-text-secondary">
        <LoaderCircle className="size-4 animate-spin" />
        در حال بارگذاری جایگاه سازمانی…
      </div>
    );
  }

  if (query.isError || !query.data) {
    return (
      <p className="rounded-2xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger">
        {getApiErrorMessage(query.error, "بارگذاری جایگاه سازمانی ناموفق بود.")}
      </p>
    );
  }

  return (
    <section
      id="profile-org-context"
      className="scroll-mt-4 space-y-3 rounded-2xl border border-border bg-surface p-5"
    >
      <div>
        <h2 className="text-sm font-bold text-text-primary">{heading}</h2>
        <p className="mt-1 text-xs leading-5 text-text-secondary">
          {subheading}
        </p>
      </div>
      <OrgContextBody data={query.data} positionJobStatus={positionJobStatus} />
    </section>
  );
}
