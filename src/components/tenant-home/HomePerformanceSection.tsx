import { Link } from "react-router";
import { CalendarRange } from "lucide-react";
import type { TenantHomeOverview } from "../../tenant-home/types";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import { ActionTooltip } from "../ui/ActionTooltip";
import { StoppedEvaluationsKpi } from "./StoppedEvaluationsKpi";
import { homeDashboardSectionClass } from "./homeDashboardLayout";

type HomePerformanceSectionProps = {
  performanceCycle: TenantHomeOverview["performanceCycle"];
  stoppedEvaluations: TenantHomeOverview["stoppedEvaluations"];
  onOpenStoppedEvaluations: () => void;
  showGlobalNoCycleCallout: boolean;
};

export function HomePerformanceSection({
  performanceCycle,
  stoppedEvaluations,
  onOpenStoppedEvaluations,
  showGlobalNoCycleCallout,
}: HomePerformanceSectionProps) {
  return (
    <section
      className={homeDashboardSectionClass}
      aria-labelledby="performance-title"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="performance-title" className="text-base font-semibold text-text-primary">
            مدیریت عملکرد
          </h2>
          <p className="mt-0.5 text-xs text-text-secondary">
            دوره ارزیابی و پیشرفت انتساب‌ها
          </p>
        </div>
        <Link
          to="/evaluation"
          className="inline-flex h-8 items-center rounded-lg bg-primary px-3 text-xs font-semibold text-on-status hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          هاب ارزیابی
        </Link>
      </div>

      {performanceCycle ? (
        <ActiveCycleBody
          cycle={performanceCycle}
          stoppedEvaluations={stoppedEvaluations}
          onOpenStoppedEvaluations={onOpenStoppedEvaluations}
        />
      ) : (
        <NoCycleBody
          stoppedEvaluations={stoppedEvaluations}
          onOpenStoppedEvaluations={onOpenStoppedEvaluations}
          showGlobalNoCycleCallout={showGlobalNoCycleCallout}
        />
      )}
    </section>
  );
}

function NoCycleBody({
  stoppedEvaluations,
  onOpenStoppedEvaluations,
  showGlobalNoCycleCallout,
}: {
  stoppedEvaluations: TenantHomeOverview["stoppedEvaluations"];
  onOpenStoppedEvaluations: () => void;
  showGlobalNoCycleCallout: boolean;
}) {
  return (
    <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_minmax(11rem,14rem)] sm:items-stretch">
      <div className="flex items-center gap-2.5 rounded-lg bg-background/25 px-3 py-2.5 text-xs text-text-secondary">
        <CalendarRange className="size-4 shrink-0 text-text-muted" aria-hidden />
        <p>
          {showGlobalNoCycleCallout
            ? "شاخص‌های دوره فعال پس از فعال‌سازی در این بخش نمایش داده می‌شوند."
            : "در حال حاضر دوره ارزیابی فعالی برای نمایش پیشرفت وجود ندارد."}
        </p>
      </div>
      <StoppedEvaluationsKpi
        summary={stoppedEvaluations}
        onOpenDetails={onOpenStoppedEvaluations}
        compactHints={showGlobalNoCycleCallout}
      />
    </div>
  );
}

function ActiveCycleBody({
  cycle,
  stoppedEvaluations,
  onOpenStoppedEvaluations,
}: {
  cycle: NonNullable<TenantHomeOverview["performanceCycle"]>;
  stoppedEvaluations: TenantHomeOverview["stoppedEvaluations"];
  onOpenStoppedEvaluations: () => void;
}) {
  const awaiting = cycle.operational?.awaitingPublishCount ?? 0;
  const inProgress = cycle.totals.active;

  return (
    <div className="mt-4 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-md bg-primary-light px-2 py-0.5 text-xs font-semibold text-primary">
          دوره {toFarsiNumber(String(cycle.cycle.cycleNumber))}
        </span>
        <span className="text-sm font-medium text-text-primary">{cycle.cycle.name}</span>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
        <CycleProgressRing percent={cycle.progressPercent} />
        <dl className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2 xl:grid-cols-5">
          <Stat label="تکمیل‌شده" value={cycle.totals.completed} />
          <Stat label="در جریان" value={inProgress} />
          <Stat
            label="بسته / ناتمام"
            value={cycle.totals.closed}
            hint="انتساب‌های بسته‌شده بدون تکمیل موفق در دوره جاری (وضعیت CLOSED در دامنه ارزیابی)."
          />
          <Stat label="منتظر انتشار" value={awaiting} />
          <StoppedEvaluationsKpi
            summary={stoppedEvaluations}
            onOpenDetails={onOpenStoppedEvaluations}
            className="sm:col-span-2 xl:col-span-1"
          />
        </dl>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: number;
  hint?: string;
}) {
  return (
    <div className="rounded-lg bg-background/25 px-2.5 py-2">
      <dt className="text-[11px] font-normal text-text-secondary">
        {hint ? (
          <ActionTooltip label={hint}>
            <span className="cursor-help border-b border-dotted border-text-muted/60">
              {label}
            </span>
          </ActionTooltip>
        ) : (
          label
        )}
      </dt>
      <dd className="text-lg font-bold tabular-nums text-text-primary">
        {toFarsiNumber(String(value))}
      </dd>
    </div>
  );
}

function CycleProgressRing({ percent }: { percent: number }) {
  const p = Math.min(100, Math.max(0, percent));
  return (
    <div
      className="relative h-14 w-14 shrink-0"
      role="img"
      aria-label={`پیشرفت ${p} درصد`}
    >
      <svg viewBox="0 0 36 36" className="size-full -rotate-90">
        <circle
          cx="18"
          cy="18"
          r="15.5"
          fill="none"
          className="stroke-border"
          strokeWidth="3"
        />
        <circle
          cx="18"
          cy="18"
          r="15.5"
          fill="none"
          className="stroke-primary"
          strokeWidth="3"
          strokeDasharray={`${(p / 100) * 97.4} 97.4`}
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[11px] font-bold tabular-nums">
        {toFarsiNumber(String(p))}٪
      </span>
    </div>
  );
}