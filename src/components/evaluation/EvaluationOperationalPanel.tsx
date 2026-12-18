import { LoaderCircle } from "lucide-react";
import { getEvaluationErrorMessage as getApiErrorMessage } from "../../evaluation/evaluationErrorCopy";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import { Button } from "../ui/Button";

type EvaluationHealth = {
  status: string;
  implementationPhase: number;
};

type EvaluationOperationalPanelProps = {
  healthLoading: boolean;
  healthError: unknown;
  health: EvaluationHealth | undefined;
  onOpenSchedule: () => void;
};

export function EvaluationOperationalPanel({
  healthLoading,
  healthError,
  health,
  onOpenSchedule,
}: EvaluationOperationalPanelProps) {
  return (
    <section
      className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5"
      aria-labelledby="evaluation-ops-heading"
    >
      <h2
        id="evaluation-ops-heading"
        className="text-sm font-bold text-text-primary"
      >
        عملیات و زمان‌بندی فازها
      </h2>
      <p className="mt-2 text-xs leading-6 text-text-secondary">
        انتقال فازهای INITIAL، DURING و FINAL معمولاً با job زمان‌بندی‌شدهٔ
        بیرونی (cron) انجام می‌شود. بدون آن، مهلت‌های گذشته ممکن است خودکار
        جلو نروند. دکمهٔ زیر فقط اجرای دستی همان منطق برای دوره‌های فعال شرکت
        است — برای محیط واقعی، scheduler را هم پیکربندی کنید.
      </p>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        {healthLoading ? (
          <span
            className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1.5 text-xs text-text-secondary"
            role="status"
          >
            <LoaderCircle
              className="size-3.5 animate-spin"
              aria-hidden="true"
            />
            در حال بررسی وضعیت ماژول...
          </span>
        ) : healthError ? (
          <p className="text-xs text-danger" role="alert">
            {getApiErrorMessage(
              healthError,
              "دریافت وضعیت ماژول ارزیابی انجام نشد.",
            )}
          </p>
        ) : health ? (
          <span className="inline-flex flex-wrap items-center gap-2 rounded-full border border-success/20 bg-success/5 px-3 py-1.5 text-xs font-medium text-success">
            وضعیت ماژول: {health.status} · پیاده‌سازی تا فاز{" "}
            {toFarsiNumber(String(health.implementationPhase))}
          </span>
        ) : null}
        <Button
          type="button"
          onClick={onOpenSchedule}
          className="h-9 rounded-lg border border-warning/30 px-3 text-xs font-semibold text-warning hover:bg-warning/5"
        >
          اجرای دستی زمان‌بندی فازها
        </Button>
      </div>
    </section>
  );
}