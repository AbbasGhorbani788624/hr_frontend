import type { EvaluationCycleOperationalDisplay } from "../../evaluation/evaluationCycleOperationalDisplay";
import { toFarsiNumber } from "../../utils/TofarsiNumber";

export function EvaluationCycleOperationalStatus({
  display,
  compact = false,
}: {
  display: EvaluationCycleOperationalDisplay;
  compact?: boolean;
}) {
  return (
    <div
      className={`space-y-1.5 ${compact ? "mt-1" : "mt-2"}`}
      data-operational-kind={display.kind}
    >
      <p className="text-xs text-text-secondary">
        <span className="font-semibold text-text-primary">وضعیت عملیاتی: </span>
        {display.label}
      </p>
      {!compact && display.hint ? (
        <p className="text-xs leading-5 text-text-secondary">{display.hint}</p>
      ) : null}
      {!compact && display.finalPhaseDeadlineEnded != null ? (
        <p className="text-xs text-text-secondary">
          مهلت مرحله نهایی:{" "}
          <span className="font-medium text-text-primary">
            {display.finalPhaseDeadlineEnded ? "پایان‌یافته" : "در جریان"}
          </span>
        </p>
      ) : null}
      {!compact &&
      display.completedAssignments != null &&
      display.totalAssignments != null &&
      display.totalAssignments > 0 ? (
        <p className="text-xs text-text-secondary">
          تخصیص‌ها:{" "}
          <span className="font-medium text-text-primary">
            {toFarsiNumber(String(display.completedAssignments))} تکمیل‌شده از{" "}
            {toFarsiNumber(String(display.totalAssignments))} تخصیص
          </span>
        </p>
      ) : null}
    </div>
  );
}