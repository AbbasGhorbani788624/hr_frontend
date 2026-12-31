import { HelpCircle } from "lucide-react";
import type { TenantHomeTopManagerPerformance } from "../../tenant-home/types";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import { ActionTooltip } from "../ui/ActionTooltip";
import { MANAGER_RANKING_MIN_SAMPLE } from "./tenantHomeEvaluationMetrics";
import { homeDashboardSectionMutedClass } from "./homeDashboardLayout";

const METRIC_DISCLAIMER =
  "این شاخص بر اساس نرخ تکمیل و تعداد ارزیابی‌های متوقف‌شده مدیر در دوره فعال محاسبه می‌شود و نشان‌دهنده کیفیت کلی رهبری یا عملکرد منابع انسانی مدیر نیست. " +
  `حداقل ${MANAGER_RANKING_MIN_SAMPLE} انتساب ارزیابی از بالا به پایین برای هر مدیر لازم است. حداکثر سه مدیر با بهترین نرخ تکمیل نمایش داده می‌شود.`;

type TopManagersEvaluationPerformanceProps = {
  managers: TenantHomeTopManagerPerformance[];
  hasActiveCycle: boolean;
  showGlobalNoCycleCallout: boolean;
};

export function TopManagersEvaluationPerformance({
  managers,
  hasActiveCycle,
  showGlobalNoCycleCallout,
}: TopManagersEvaluationPerformanceProps) {
  return (
    <section
      aria-labelledby="top-managers-eval-title"
      className={homeDashboardSectionMutedClass}
    >
      <div className="flex flex-wrap items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id="top-managers-eval-title"
              className="text-base font-semibold text-text-primary"
            >
              وضعیت تکمیل ارزیابی مدیران
            </h2>
            <MetricExplanationButton />
          </div>
          <p className="mt-0.5 text-xs text-text-secondary">
            مقایسه نرخ تکمیل ارزیابی‌های از بالا به پایین در مدیران واحدها
            {hasActiveCycle ? " · دوره فعال" : null}
          </p>
        </div>
      </div>

      {!hasActiveCycle ? (
        <p className="mt-3 text-sm text-text-secondary" role="status">
          {showGlobalNoCycleCallout
            ? "وابسته به دوره ارزیابی فعال."
            : "برای محاسبه این بخش، یک دوره ارزیابی فعال لازم است."}
        </p>
      ) : managers.length === 0 ? (
        <p className="mt-3 text-sm text-text-secondary" role="status">
          پس از فراهم شدن داده‌های کافی از دوره ارزیابی، وضعیت تکمیل ارزیابی مدیران در این
          بخش نمایش داده می‌شود.
        </p>
      ) : (
        <ul className="mt-4 space-y-2.5">
          {managers.map((manager) => (
            <ManagerRow key={manager.managerEmployeeId} manager={manager} />
          ))}
        </ul>
      )}
    </section>
  );
}

function MetricExplanationButton() {
  return (
    <ActionTooltip label={METRIC_DISCLAIMER}>
      <button
        type="button"
        className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-background/40 hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        aria-label="درباره شاخص تکمیل ارزیابی مدیران"
      >
        <HelpCircle className="size-4" aria-hidden />
      </button>
    </ActionTooltip>
  );
}

function ManagerRow({ manager }: { manager: TenantHomeTopManagerPerformance }) {
  const percent = Math.round(manager.completionRate * 100);
  const clampedPercent = Math.min(100, Math.max(0, percent));

  return (
    <li className="flex flex-col gap-3 rounded-xl bg-background/25 p-3 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-text-primary">{manager.managerName}</p>
        <p className="mt-0.5 text-xs text-text-secondary">{manager.departmentName}</p>
        <p className="mt-2 text-xs text-text-secondary">
          {toFarsiNumber(String(manager.completed))} از{" "}
          {toFarsiNumber(String(manager.total))} ارزیابی تکمیل‌شده
          {manager.closed > 0 ? (
            <>
              <span className="text-text-muted"> · </span>
              {toFarsiNumber(String(manager.closed))} ارزیابی متوقف‌شده
            </>
          ) : null}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-3 sm:w-36">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-border/50">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${clampedPercent}%` }}
            role="presentation"
          />
        </div>
        <span className="text-lg font-bold tabular-nums text-text-primary">
          {toFarsiNumber(String(clampedPercent))}٪
        </span>
      </div>
    </li>
  );
}