import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { listDevelopmentPlanSummaries } from "../../../evaluation/developmentPlanApi";
import { developmentPlanHref } from "./developmentPlanRoutes";
import { developmentPlanStatusLabel } from "../../../evaluation/developmentPlanDisplay";
import { formatPersianDate } from "../../../evaluation/evaluationParticipationDisplay";
import { getApiErrorMessage } from "../../../lib/api";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";

export function DevelopmentPlanListTable({ companyId }: { companyId: string }) {
  const query = useQuery({
    queryKey: ["evaluation", companyId, "development-plan-summaries"],
    queryFn: () => listDevelopmentPlanSummaries(companyId),
    enabled: Boolean(companyId),
  });

  if (query.isLoading) {
    return (
      <p className="text-sm text-text-secondary" role="status">
        در حال بارگذاری برنامه‌های توسعه…
      </p>
    );
  }

  if (query.error) {
    return (
      <p className="text-sm text-danger" role="alert">
        {getApiErrorMessage(query.error, "دریافت لیست برنامه توسعه ناموفق بود.")}
      </p>
    );
  }

  const rows = query.data ?? [];
  if (rows.length === 0) {
    return (
      <p className="rounded-xl border border-border bg-surface/80 p-4 text-sm text-text-secondary">
        هنوز برنامه توسعه‌ای برای نمایش نیست. پس از انتشار تحلیل نهایی، برنامه فردی
        به‌صورت خودکار آماده می‌شود.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-text-secondary">
          هر ردیف یک ارزیابی (دوره + ارزیاب) است؛ از لینک کنار برای مرور توصیه‌ها و اقدامات
          به تفکیک دوره استفاده کنید.
        </p>
        <Link
          to="/evaluation/participation/development-plan-actions"
          className="rounded-xl border border-primary/30 bg-primary/5 px-3 py-2 text-xs font-bold text-primary"
        >
          اقدامات و توصیه‌ها به تفکیک دوره
        </Link>
      </div>
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="min-w-full text-start text-sm">
        <thead className="border-b border-border bg-background/80 text-xs font-semibold text-text-secondary">
          <tr>
            <th className="px-3 py-2.5">عنوان دوره مدیریت عملکرد</th>
            <th className="px-3 py-2.5">وضعیت برنامه</th>
            <th className="px-3 py-2.5">شروع</th>
            <th className="px-3 py-2.5">پایان</th>
            <th className="px-3 py-2.5">ارزیاب</th>
            <th className="px-3 py-2.5">عملیات</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/70">
          {rows.map((row) => (
            <tr key={row.planId} className="bg-surface/60">
              <td className="px-3 py-3 font-semibold text-text-primary">
                {row.cycleTitle}
              </td>
              <td className="px-3 py-3">
                <span className="inline-flex rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                  {developmentPlanStatusLabel(row.status)}
                </span>
              </td>
              <td className="px-3 py-3 text-text-secondary">
                {formatPersianDate(row.planStartDate) ?? "—"}
              </td>
              <td className="px-3 py-3 text-text-secondary">
                {formatPersianDate(row.planEndDate) ?? "—"}
              </td>
              <td className="px-3 py-3 text-text-secondary">{row.evaluatorName}</td>
              <td className="px-3 py-3">
                <Link
                  to={developmentPlanHref(row.assignmentId, "participation")}
                  className="text-xs font-bold text-primary hover:underline"
                >
                  مشاهده جدول
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="border-t border-border px-3 py-2 text-[11px] text-text-secondary">
        میانگین پیشرفت در جدول جزئیات هر دوره قابل ثبت است (
        {toFarsiNumber(String(rows.length))} مورد)
      </p>
    </div>
    </div>
  );
}