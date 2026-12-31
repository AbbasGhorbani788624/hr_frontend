import { Check, CircleAlert } from "lucide-react";
import { toFarsiNumber } from "../../utils/TofarsiNumber";

export type WizardStepId = 1 | 2 | 3 | 4;

const WIZARD_STEPS: { id: WizardStepId; label: string }[] = [
  { id: 1, label: "اطلاعات دوره" },
  { id: 2, label: "روش‌های ارزیابی" },
  { id: 3, label: "محدوده و تخصیص" },
  { id: 4, label: "بررسی نهایی" },
];

type EvaluationCycleWizardStepperProps = {
  currentStep: WizardStepId;
  stepComplete: Record<WizardStepId, boolean>;
  stepError: Partial<Record<WizardStepId, boolean>>;
  maxReachableStep: WizardStepId;
  onStepSelect: (step: WizardStepId) => void;
};

export function EvaluationCycleWizardStepper({
  currentStep,
  stepComplete,
  stepError,
  maxReachableStep,
  onStepSelect,
}: EvaluationCycleWizardStepperProps) {
  return (
    <nav
      aria-label="مراحل ایجاد دوره"
      className="rounded-xl border border-border bg-surface p-3 sm:p-4"
    >
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        {WIZARD_STEPS.map((step, index) => {
          const isCurrent = step.id === currentStep;
          const isDone = stepComplete[step.id] && !isCurrent;
          const hasError = Boolean(stepError[step.id]);
          const clickable =
            step.id < currentStep ||
            (step.id > currentStep &&
              Array.from({ length: step.id - 1 }, (_, i) => (i + 1) as WizardStepId).every(
                (id) => stepComplete[id],
              )) ||
            (step.id <= maxReachableStep && step.id !== currentStep && stepComplete[step.id]);

          return (
            <li key={step.id} className="min-w-0">
              <button
                type="button"
                disabled={!clickable && step.id !== currentStep}
                aria-current={isCurrent ? "step" : undefined}
                onClick={() => {
                  if (step.id === currentStep) return;
                  if (!clickable) return;
                  onStepSelect(step.id);
                }}
                className={`flex min-h-11 w-full items-center gap-2 rounded-lg border px-2.5 py-2 text-right text-xs font-semibold transition sm:px-3 ${
                  isCurrent
                    ? "border-primary bg-surface-selected text-text-primary ring-2 ring-primary/15"
                    : hasError
                      ? "border-danger/40 bg-danger/5 text-danger"
                      : isDone
                        ? "border-success/40 bg-success/5 text-success hover:border-success/60"
                        : clickable
                          ? "border-border bg-background text-text-secondary hover:border-primary/30"
                          : "cursor-not-allowed border-border bg-background/50 text-text-secondary opacity-60"
                }`}
              >
                <span
                  className={`flex size-7 shrink-0 items-center justify-center rounded-full text-[11px] ${
                    isCurrent
                      ? "bg-primary text-white"
                      : hasError
                        ? "bg-danger/15 text-danger"
                        : isDone
                          ? "bg-success/15 text-success"
                          : "bg-primary/10 text-primary"
                  }`}
                  aria-hidden="true"
                >
                  {hasError && !isCurrent ? (
                    <CircleAlert className="size-3.5" />
                  ) : isDone ? (
                    <Check className="size-3.5" />
                  ) : (
                    toFarsiNumber(String(index + 1))
                  )}
                </span>
                <span className="min-w-0 flex-1 truncate leading-5">{step.label}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}