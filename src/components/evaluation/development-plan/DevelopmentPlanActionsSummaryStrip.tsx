import { toFarsiNumber } from "../../../utils/TofarsiNumber";

export function DevelopmentPlanActionsSummaryStrip({
  total,
  completed,
  inProgress,
  notStarted,
  averageProgress,
  showExecutionProgress,
}: {
  total: number;
  completed: number;
  inProgress: number;
  notStarted: number;
  averageProgress: number;
  showExecutionProgress: boolean;
}) {
  if (total === 0) {
    return null;
  }

  return (
    <div
      className="flex flex-wrap items-stretch gap-2 rounded-xl border border-border/80 bg-surface/60 px-3 py-2.5 text-sm sm:gap-4 sm:px-4"
      aria-label="خلاصه اقدامات"
    >
      <SummaryItem label="کل اقدامات" value={total} />
      {showExecutionProgress ? (
        <>
          <SummaryItem label="تکمیل‌شده" value={completed} />
          <SummaryItem label="در حال انجام" value={inProgress} />
          <SummaryItem label="شروع‌نشده" value={notStarted} />
          <SummaryItem label="پیشرفت میانگین" value={averageProgress} suffix="٪" />
        </>
      ) : (
        <span className="flex items-center text-xs text-text-secondary sm:text-sm">
          در مرحله پیش‌نویس فقط وضعیت زمان‌بندی نمایش داده می‌شود.
        </span>
      )}
    </div>
  );
}

function SummaryItem({
  label,
  value,
  suffix = "",
}: {
  label: string;
  value: number;
  suffix?: string;
}) {
  return (
    <div className="flex min-w-[4.5rem] flex-col gap-0.5">
      <span className="text-xs text-text-secondary">{label}</span>
      <span className="text-base font-bold tabular-nums text-text-primary">
        {toFarsiNumber(String(value))}
        {suffix}
      </span>
    </div>
  );
}
