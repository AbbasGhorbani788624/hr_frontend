import { useQuery } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import {
  assignmentTimingLabel,
  directManagerReasonLabel,
  formatManagerPerson,
} from "../organization/orgStructureLabels";
import { positionJobRequirementStatusLabel } from "./assignmentStatusLabels";

type OrgSummary = {
  employee: {
    name: string;
    employeeCode: string | null;
    employmentStatus: string;
  };
  org: {
    asOfDate: string;
    position: {
      positionTitle: string | null;
      workDepartmentName: string | null;
      structuralDepartmentName: string | null;
      assignmentTiming: string;
    } | null;
    job: {
      jobTitle: string | null;
      assignmentTiming: string;
    } | null;
    directManager: {
      parentPositionTitle: string | null;
      managerEmployee: { id: string; name: string } | null;
      reason: string | null;
    } | null;
    reportingChain: {
      positionTitle: string | null;
      occupantName: string | null;
    }[];
  };
};

export function EmployeeOrgSummaryCard({
  companyId,
  employeeId,
  positionJobStatus,
}: {
  companyId: string;
  employeeId: string;
  positionJobStatus?: string;
}) {
  const query = useQuery({
    queryKey: ["company", companyId, "employee", employeeId, "org-summary"],
    enabled: Boolean(companyId && employeeId),
    queryFn: async () =>
      (
        await api.get<{ success: true; data: OrgSummary }>(
          `/companies/${encodeURIComponent(companyId)}/employees/${encodeURIComponent(employeeId)}/org-summary`,
        )
      ).data.data,
  });

  if (query.isLoading) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-border bg-surface p-4 text-sm text-text-secondary">
        <LoaderCircle className="size-4 animate-spin" />
        در حال بارگذاری خلاصه سازمانی…
      </div>
    );
  }

  if (query.isError || !query.data) {
    return (
      <p className="rounded-2xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger">
        {getApiErrorMessage(query.error, "بارگذاری خلاصه سازمانی ناموفق بود.")}
      </p>
    );
  }

  const { org } = query.data;
  const dm = org.directManager;

  return (
    <section className="space-y-3 rounded-2xl border border-border bg-surface p-5">
      <h2 className="text-sm font-bold text-text-primary">
        جایگاه در ساختار سازمانی
      </h2>
      <p className="text-xs text-text-secondary">
        بر اساس انتساب‌های فعال و سلسله‌مراتب <strong>پست‌ها</strong> (نه اتصال
        مستقیم کارمند به کارمند).
      </p>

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
          empty="واحد سازمانی روی انتساب تنظیم نشده و از واحد ساختاری پست هم resolve نشده"
          hint={
            org.position?.structuralDepartmentName &&
            org.position.structuralDepartmentName !==
              org.position.workDepartmentName
              ? `واحد ساختاری پست: ${org.position.structuralDepartmentName}`
              : undefined
          }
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
          label="مدیر مستقیم (از پست بالادست)"
          value={
            dm?.managerEmployee
              ? formatManagerPerson(dm.managerEmployee)
              : dm?.parentPositionTitle
                ? `پست: ${dm.parentPositionTitle}`
                : null
          }
          empty={
            dm?.reason
              ? (directManagerReasonLabel[dm.reason] ?? dm.reason)
              : "تعیین نشده"
          }
          hint={
            dm?.reason === "NO_PARENT_POSITION"
              ? "این وضعیت یعنی پست فعلی در چارت خطی بالادست ندارد؛ به کاربر COMPANY_ADMIN ربط داده نمی‌شود."
              : dm?.reason === "PARENT_POSITION_VACANT" &&
                  dm.parentPositionTitle
                ? `پست بالادست «${dm.parentPositionTitle}» تعریف شده اما کارمند فعالی روی آن نیست.`
                : undefined
          }
        />
        {positionJobStatus ? (
          <SummaryItem
            label="وضعیت لینک پست–شغل"
            value={positionJobRequirementStatusLabel(positionJobStatus)}
          />
        ) : null}
      </dl>

      {org.reportingChain.length > 0 ? (
        <div className="rounded-xl border border-border/60 bg-background/40 p-3">
          <p className="text-xs font-medium text-text-primary">
            مسیر گزارش‌دهی (پست‌ها)
          </p>
          <ol className="mt-2 list-decimal pr-4 text-xs leading-6 text-text-secondary">
            {org.reportingChain.map((hop, i) => (
              <li key={`${hop.positionTitle}-${i}`}>
                {hop.positionTitle ?? "—"}
                {hop.occupantName
                  ? ` — ${hop.occupantName}`
                  : " — بدون اشغال‌کننده فعال"}
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </section>
  );
}

function SummaryItem({
  label,
  value,
  empty = "—",
  hint,
}: {
  label: string;
  value?: string | null;
  empty?: string;
  hint?: string;
}) {
  const hasValue = Boolean(value?.trim());
  return (
    <div>
      <dt className="text-xs text-text-secondary">{label}</dt>
      <dd
        className={`mt-0.5 font-medium ${hasValue ? "text-text-primary" : "text-warning"}`}
      >
        {hasValue ? value : empty}
      </dd>
      {hint ? (
        <p className="mt-0.5 text-[11px] text-text-secondary">{hint}</p>
      ) : null}
    </div>
  );
}
