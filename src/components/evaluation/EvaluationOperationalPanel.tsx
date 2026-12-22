import { LoaderCircle } from "lucide-react";
import { getEvaluationErrorMessage as getApiErrorMessage } from "../../evaluation/evaluationErrorCopy";
import { toFarsiNumber } from "../../utils/TofarsiNumber";

type EvaluationHealth = {
  status: string;
  implementationPhase: number;
};

type EvaluationOperationalPanelProps = {
  healthLoading: boolean;
  healthError: unknown;
  health: EvaluationHealth | undefined;
};

export function EvaluationOperationalPanel({
  healthLoading,
  healthError,
  health,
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
        انتقال فازهای INITIAL، DURING و FINAL به‌صورت خودکار توسط Worker
        زمان‌بندی ارزیابی انجام می‌شود. اجرای دستی از پنل ادمین وجود ندارد.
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
      </div>
    </section>
  );
}
