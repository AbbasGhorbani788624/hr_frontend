import { toFarsiNumber } from "../../utils/TofarsiNumber";

export type ComposeProgressStep = {
  id: string;
  label: string;
  done: boolean;
};

type EvaluationCycleComposeProgressProps = {
  steps: ComposeProgressStep[];
};

/** Legacy scroll-anchor stepper; the create/edit flow uses EvaluationCycleWizardStepper. */
export function EvaluationCycleComposeProgress({
  steps,
}: EvaluationCycleComposeProgressProps) {
  const doneCount = steps.filter((step) => step.done).length;

  return (
    <nav
      aria-label="پیشرفت تنظیم دوره"
      className="rounded-xl border border-border bg-background/60 p-3"
    >
      <p className="mb-3 text-[11px] font-medium text-text-secondary">
        {toFarsiNumber(String(doneCount))} از {toFarsiNumber(String(steps.length))}{" "}
        مرحله تکمیل شده
      </p>
      <ol className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-3">
        {steps.map((step, index) => (
          <li key={step.id} className="flex min-w-0 flex-1 items-center gap-2 sm:min-w-[8rem]">
            <button
              type="button"
              onClick={() => {
                document
                  .getElementById(`compose-${step.id}`)
                  ?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              className={`flex min-h-11 w-full items-center gap-2 rounded-lg border px-3 py-2 text-right text-xs font-semibold transition ${
                step.done
                  ? "border-success/40 bg-success/5 text-success"
                  : "border-border bg-surface text-text-secondary hover:border-primary/30"
              }`}
            >
              <span
                className={`flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] ${
                  step.done ? "bg-success/15 text-success" : "bg-primary/10 text-primary"
                }`}
                aria-hidden="true"
              >
                {toFarsiNumber(String(index + 1))}
              </span>
              <span className="min-w-0 truncate">{step.label}</span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}