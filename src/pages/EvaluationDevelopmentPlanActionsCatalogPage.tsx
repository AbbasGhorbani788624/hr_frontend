import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { useAuth } from "../auth/auth-context";
import { useCompany } from "../company/CompanyContext";
import { developmentPlanStatusLabel } from "../evaluation/developmentPlanDisplay";
import {
  type DevelopmentPlanStatus,
  type DevelopmentPlanSummary as PlanSummaryRow,
  listDevelopmentPlanSummaries,
} from "../evaluation/developmentPlanApi";
import { getApiErrorMessage } from "../lib/api";
import { PageHeader } from "../components/layout/PageHeader";
import { developmentPlanHref } from "../components/evaluation/development-plan/developmentPlanRoutes";
import { toFarsiNumber } from "../utils/TofarsiNumber";

const PLAN_STATUS_OPTIONS: { value: "" | DevelopmentPlanStatus; label: string }[] =
  [
    { value: "", label: "همه وضعیت‌های برنامه" },
    { value: "LOCKED", label: "در حال اجرا" },
    { value: "ACTIONS_DRAFT", label: "پیش‌نویس اقدامات" },
    { value: "NARRATIVE_READY", label: "پیش‌نویس برنامه" },
    { value: "GENERATING_ACTIONS", label: "در حال تولید اقدامات" },
  ];

function matchesSearch(row: PlanSummaryRow, term: string) {
  const q = term.trim().toLowerCase();
  if (!q) {
    return true;
  }
  return (
    row.cycleTitle.toLowerCase().includes(q) ||
    row.evaluatorName.toLowerCase().includes(q) ||
    row.evaluateeName.toLowerCase().includes(q)
  );
}

export function EvaluationDevelopmentPlanActionsCatalogPage() {
  const { user } = useAuth();
  const companyCtx = useCompany();
  const companyId =
    user?.employee?.companyId ?? companyCtx.companyId ?? "";
  const [searchParams] = useSearchParams();
  const highlightedAssignmentId = searchParams.get("assignment");

  const [search, setSearch] = useState("");
  const [planStatus, setPlanStatus] = useState<"" | DevelopmentPlanStatus>("");

  const summariesQuery = useQuery({
    queryKey: ["evaluation", companyId, "development-plan-summaries"],
    queryFn: () => listDevelopmentPlanSummaries(companyId),
    enabled: Boolean(companyId),
  });

  const filteredRows = useMemo(() => {
    const rows = summariesQuery.data ?? [];
    return rows.filter((row) => {
      if (planStatus && row.status !== planStatus) {
        return false;
      }
      return matchesSearch(row, search);
    });
  }, [summariesQuery.data, planStatus, search]);

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-3 pb-12 sm:px-4" dir="rtl">
      <PageHeader
        eyebrow="مدیریت عملکرد"
        title="اقدامات و توصیه‌های توسعه"
        description="هر ردیف یک ارزیابی (دوره + ارزیاب) است. با کلیک روی ردیف، صفحهٔ کامل برنامه (توصیه‌ها و اقدامات) باز می‌شود."
        variant="compact"
      />

      <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface/60 p-4 sm:flex-row sm:flex-wrap sm:items-end">
        <label className="min-w-[12rem] flex-1 text-sm font-semibold text-text-primary">
          جستجو
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.currentTarget.value)}
            placeholder="عنوان دوره یا نام ارزیاب…"
            className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm"
          />
        </label>
        <label className="min-w-[10rem] text-sm font-semibold text-text-primary">
          وضعیت برنامه
          <select
            value={planStatus}
            onChange={(event) => {
              setPlanStatus(event.currentTarget.value as "" | DevelopmentPlanStatus);
            }}
            className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm"
          >
            {PLAN_STATUS_OPTIONS.map((option) => (
              <option key={option.label} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {summariesQuery.isLoading ? (
        <p className="text-sm text-text-secondary">در حال بارگذاری دوره‌های ارزیابی…</p>
      ) : summariesQuery.error ? (
        <p className="text-sm text-danger" role="alert">
          {getApiErrorMessage(
            summariesQuery.error,
            "دریافت فهرست دوره‌های ارزیابی ناموفق بود.",
          )}
        </p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border">
          <div className="overflow-x-auto">
            <table className="min-w-full text-start text-sm">
              <thead className="border-b border-border bg-background/80 text-xs font-semibold text-text-secondary">
                <tr>
                  <th className="px-3 py-2.5">دوره مدیریت عملکرد</th>
                  <th className="px-3 py-2.5">ارزیاب</th>
                  <th className="px-3 py-2.5">ارزیابی‌شونده</th>
                  <th className="px-3 py-2.5">وضعیت</th>
                  <th className="px-3 py-2.5">اقدامات</th>
                  <th className="px-3 py-2.5">میانگین پیشرفت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {filteredRows.map((row) => {
                  const planTo = developmentPlanHref(
                    row.assignmentId,
                    "development-plan-actions",
                  );
                  const isHighlighted =
                    highlightedAssignmentId === row.assignmentId;
                  return (
                    <tr
                      key={row.assignmentId}
                      className={`bg-surface/50 hover:bg-primary/5 ${
                        isHighlighted ? "ring-1 ring-inset ring-primary/40" : ""
                      }`}
                    >
                      <td className="px-3 py-2.5 font-semibold">
                        <Link
                          to={planTo}
                          className="block text-text-primary hover:text-primary"
                        >
                          {row.cycleTitle}
                        </Link>
                      </td>
                      <td className="px-3 py-2.5">
                        <Link to={planTo} className="block text-text-secondary">
                          {row.evaluatorName}
                        </Link>
                      </td>
                      <td className="px-3 py-2.5">
                        <Link to={planTo} className="block text-text-secondary">
                          {row.evaluateeName}
                        </Link>
                      </td>
                      <td className="px-3 py-2.5">
                        <Link to={planTo} className="inline-block">
                          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                            {developmentPlanStatusLabel(row.status)}
                          </span>
                        </Link>
                      </td>
                      <td className="px-3 py-2.5 tabular-nums">
                        <Link to={planTo} className="block text-text-primary">
                          {toFarsiNumber(String(row.actionCount))}
                        </Link>
                      </td>
                      <td className="px-3 py-2.5 tabular-nums">
                        <Link to={planTo} className="block text-text-primary">
                          {toFarsiNumber(String(row.averageProgressPercent))}٪
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {filteredRows.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-text-secondary">
              ارزیابی‌ای برای نمایش نیست.
            </p>
          ) : (
            <p className="border-t border-border px-3 py-2 text-xs text-text-secondary">
              {toFarsiNumber(String(filteredRows.length))} ارزیابی — روی هر ردیف
              کلیک کنید تا مستقیماً به صفحهٔ برنامه بروید.
            </p>
          )}
        </div>
      )}

      {!summariesQuery.isLoading && (summariesQuery.data?.length ?? 0) > 0 ? (
        <p className="text-center text-xs text-text-secondary">
          پس از باز کردن برنامه، روی هر اقدام کلیک کنید تا جزئیات و ثبت پیشرفت انجام
          شود.
        </p>
      ) : null}
    </main>
  );
}