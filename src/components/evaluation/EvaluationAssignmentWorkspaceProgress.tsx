import { Check } from "lucide-react";

export type WorkspaceProgressStepState = "done" | "current" | "upcoming";

export type WorkspaceProgressStep = {
  id: string;
  label: string;
  state: WorkspaceProgressStepState;
  hint?: string;
};

type Props = {
  steps: WorkspaceProgressStep[];
  className?: string;
};

function stepCircleClass(state: WorkspaceProgressStepState) {
  if (state === "done") {
    return "border-success/40 bg-success/15 text-success";
  }
  if (state === "current") {
    return "border-primary/50 bg-primary/15 text-primary ring-2 ring-primary/20";
  }
  return "border-border bg-background text-text-secondary";
}

export function EvaluationAssignmentWorkspaceProgress({
  steps,
  className = "",
}: Props) {
  if (steps.length === 0) {
    return null;
  }

  return (
    <nav
      className={`rounded-xl border border-border/80 bg-background/50 p-3 sm:p-4 ${className}`}
      aria-label="پیشرفت کار در این فاز"
    >
      <ol className="flex flex-col gap-3 sm:flex-row sm:items-stretch sm:gap-2">
        {steps.map((step, index) => (
          <li
            key={step.id}
            className="flex min-w-0 flex-1 flex-col gap-1 sm:items-center sm:text-center"
          >
            <div className="flex items-center gap-2 sm:flex-col sm:gap-1.5">
              <span
                className={`flex size-8 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${stepCircleClass(step.state)}`}
                aria-hidden="true"
              >
                {step.state === "done" ? (
                  <Check className="size-4" />
                ) : (
                  index + 1
                )}
              </span>
              <span
                className={`text-xs font-semibold sm:mt-0 ${
                  step.state === "current"
                    ? "text-primary"
                    : step.state === "done"
                      ? "text-text-primary"
                      : "text-text-secondary"
                }`}
              >
                {step.label}
                <span className="sr-only">
                  {step.state === "done"
                    ? " — انجام‌شده"
                    : step.state === "current"
                      ? " — مرحله فعلی"
                      : " — در انتظار"}
                </span>
              </span>
            </div>
            {step.hint ? (
              <p className="text-[11px] leading-5 text-text-secondary sm:px-1">
                {step.hint}
              </p>
            ) : null}
          </li>
        ))}
      </ol>
    </nav>
  );
}