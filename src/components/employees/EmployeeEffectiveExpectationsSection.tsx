import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, LoaderCircle } from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { positionJobRequirementStatusLabel } from "./assignmentStatusLabels";
import { EmployeeExpectedCompetenciesPanel } from "./EmployeeExpectedCompetenciesPanel";

type ResolutionContext = {
  workDepartment: { name: string } | null;
  positionJobRequirementStatus: string;
  primaryPositionAssignment?: {
    position?: { title: string } | null;
  } | null;
  primaryJobAssignment?: {
    job?: { title: string } | null;
  } | null;
};

function assignmentContextIssues(context: ResolutionContext | undefined): string[] {
  if (!context) return [];
  const issues: string[] = [];
  if (!context.primaryPositionAssignment) {
    issues.push("انتساب پست فعال ثبت نشده است.");
  }
  if (!context.workDepartment?.name) {
    issues.push("واحد کاری روی پست فعال تنظیم نشده است.");
  }
  if (!context.primaryJobAssignment) {
    issues.push("انتساب شغل فعال ثبت نشده است.");
  }
  if (context.positionJobRequirementStatus === "INVALID") {
    issues.push("برای جفت پست و شغل فعلی، لینک پست–شغل در ساختار سازمان تعریف نشده است.");
  }
  return issues;
}

export function EmployeeEffectiveExpectationsSection({
  companyId,
  employeeId,
}: {
  companyId: string;
  employeeId: string;
}) {
  const resolutionQuery = useQuery({
    queryKey: ["company", companyId, "employee", employeeId, "profile-resolution"],
    enabled: Boolean(companyId && employeeId),
    queryFn: async () =>
      (
        await api.get<{
          success: true;
          data: { context: ResolutionContext };
        }>(
          `/companies/${encodeURIComponent(companyId)}/employees/${encodeURIComponent(employeeId)}/profile-resolution`,
        )
      ).data.data,
  });

  const context = resolutionQuery.data?.context;
  const issues = assignmentContextIssues(context);
  const showAssignmentBanner = !resolutionQuery.isLoading && issues.length > 0;

  return (
    <section className="space-y-3 rounded-2xl border border-border bg-surface p-5">
      <div>
        <h2 className="text-sm font-bold text-text-primary">انتظارات مؤثر کارمند</h2>
        <p className="mt-1 text-xs leading-5 text-text-secondary">
          تجمیع‌شده از انتظارات تعریف‌شده و انتساب‌های فعال؛ با باز کردن هر
          ردیف، منبع و قانون ادغام را ببینید.
        </p>
      </div>

      {resolutionQuery.isLoading ? (
        <div className="flex items-center gap-2 text-xs text-text-secondary">
          <LoaderCircle className="size-4 animate-spin" />
          در حال بارگذاری زمینهٔ انتساب…
        </div>
      ) : resolutionQuery.isError ? (
        <p className="text-xs text-danger" role="alert">
          {getApiErrorMessage(resolutionQuery.error, "بارگذاری زمینه ناموفق بود.")}
        </p>
      ) : (
        <div className="rounded-xl border border-border/60 bg-background px-3 py-2 text-xs text-text-secondary">
          <span className="text-text-primary">زمینهٔ امروز: </span>
          پست{" "}
          {context?.primaryPositionAssignment?.position?.title ?? (
            <span className="text-warning">ثبت نشده</span>
          )}
          {" · "}
          واحد کاری{" "}
          {context?.workDepartment?.name ?? <span className="text-warning">ثبت نشده</span>}
          {" · "}
          شغل{" "}
          {context?.primaryJobAssignment?.job?.title ?? (
            <span className="text-warning">ثبت نشده</span>
          )}
          {" · "}
          وضعیت پست/شغل:{" "}
          {positionJobRequirementStatusLabel(context?.positionJobRequirementStatus ?? "")}
        </div>
      )}

      {showAssignmentBanner ? (
        <div
          className="flex flex-wrap items-start gap-2 rounded-xl border border-warning/40 bg-warning/10 px-3 py-2 text-xs text-text-primary"
          role="status"
        >
          <AlertTriangle className="size-4 shrink-0 text-warning" aria-hidden />
          <div className="min-w-0 flex-1 space-y-1">
            <p className="font-medium">
              انتساب سازمانی ناقص است؛ ممکن است فقط بخشی از انتظارات (مثلاً سطح شرکت)
              در تجمیع دیده شود.
            </p>
            <ul className="list-inside list-disc text-text-secondary">
              {issues.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <a
              href="#employee-assignments"
              className="inline-block font-medium text-primary hover:underline"
            >
              تکمیل انتساب‌های کارمند
            </a>
          </div>
        </div>
      ) : null}

      <EmployeeExpectedCompetenciesPanel companyId={companyId} employeeId={employeeId} />

      <p className="text-[11px] leading-5 text-text-secondary">
        اگر برخی انتظارات شایستگی برای این کارمند تعریف نشده‌اند، ابتدا آن‌ها را در
        بخش{" "}
        <Link to="/expectations" className="text-primary hover:underline">
          انتظارات سازمانی
        </Link>{" "}
        فعال کنید؛ سپس انتساب‌های سازمانی کارمند را تکمیل کنید.
      </p>
    </section>
  );
}