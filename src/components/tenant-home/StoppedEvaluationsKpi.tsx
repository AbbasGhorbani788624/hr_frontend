import { ChevronLeft, OctagonPause } from "lucide-react";
import type { TenantHomeStoppedEvaluationsSummary } from "../../tenant-home/types";
import { toFarsiNumber } from "../../utils/TofarsiNumber";

type StoppedEvaluationsKpiProps = {
  summary: TenantHomeStoppedEvaluationsSummary;
  onOpenDetails: () => void;
  /** When a global no-cycle callout is shown, keep hints minimal. */
  compactHints?: boolean;
  className?: string;
};

export function StoppedEvaluationsKpi({
  summary,
  onOpenDetails,
  compactHints = false,
  className = "",
}: StoppedEvaluationsKpiProps) {
  const hasActiveCycle = Boolean(summary.cycleId);
  const hasAttention = summary.count > 0;

  const cycleHint = hasActiveCycle
    ? summary.cycleName
      ? `دوره فعال: ${summary.cycleName}`
      : "محدود به دوره ارزیابی فعال"
    : compactHints
      ? "پس از فعال‌سازی دوره به‌روز می‌شود"
      : "مرتبط با دوره ارزیابی فعال";

  const surfaceClass = hasAttention
    ? "bg-warning-subtle/20 ring-warning/35 hover:bg-warning-subtle/30 hover:ring-warning/45"
    : "bg-background/30 ring-border/60 hover:bg-background/50 hover:ring-primary/25";

  const iconClass = hasAttention ? "text-warning" : "text-text-secondary";

  return (
    <button
      type="button"
      onClick={onOpenDetails}
      className={`flex h-full min-h-[5.5rem] w-full flex-col rounded-xl p-3 text-start ring-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${surfaceClass} ${className}`}
      aria-label={`ارزیابی‌های متوقف‌شده: ${summary.count}. مشاهده فهرست`}
    >
      <div className="flex items-center justify-between gap-2">
        <OctagonPause className={`size-4 shrink-0 ${iconClass}`} aria-hidden />
        <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-primary">
          مشاهده فهرست
          <ChevronLeft className="size-3" aria-hidden />
        </span>
      </div>
      <p
        className={`mt-2 text-xl font-bold tabular-nums leading-none ${
          hasAttention ? "text-warning" : "text-text-primary"
        }`}
      >
        {toFarsiNumber(String(summary.count))}
      </p>
      <p className="mt-1 text-xs font-medium text-text-primary">ارزیابی‌های متوقف‌شده</p>
      <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-text-muted">
        {cycleHint}
      </p>
    </button>
  );
}