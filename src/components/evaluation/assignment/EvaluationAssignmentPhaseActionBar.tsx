import type { ReactNode } from "react";

type Props = {
  context?: string | null;
  deadlineLabel?: string | null;
  action?: ReactNode;
};

export function EvaluationAssignmentPhaseActionBar({
  context,
  deadlineLabel,
  action,
}: Props) {
  if (!action && !deadlineLabel && !context) {
    return null;
  }

  return (
    <div
      className="flex flex-col gap-3 rounded-xl border border-primary/15 bg-primary/5 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4"
      role="region"
      aria-label="اقدام فاز جاری"
    >
      <div className="min-w-0 space-y-1">
        {context ? (
          <p className="text-xs leading-5 text-text-secondary">{context}</p>
        ) : null}
        {deadlineLabel ? (
          <p className="text-xs font-semibold text-text-primary">{deadlineLabel}</p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}