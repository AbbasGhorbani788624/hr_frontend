import { Check } from "lucide-react";
import type { DevelopmentPlanStepperModel } from "./developmentPlanStepperState";

export function DevelopmentPlanStepper({ model }: { model: DevelopmentPlanStepperModel }) {
  return (
    <nav aria-label="مراحل برنامه توسعه فردی" className="w-full">
      <ol className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-2">
        {model.steps.map((step, index) => {
          const isComplete = step.state === "complete";
          const isCurrent = step.state === "current";
          return (
            <li
              key={step.id}
              className="flex min-w-0 flex-1 items-start gap-2 sm:flex-col sm:items-stretch"
            >
              <div className="flex items-center gap-2 sm:w-full">
                <span
                  className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    isComplete
                      ? "bg-primary text-white"
                      : isCurrent
                        ? "bg-primary/20 text-primary ring-2 ring-primary/50"
                        : "bg-surface text-text-secondary ring-1 ring-border"
                  }`}
                  aria-current={isCurrent ? "step" : undefined}
                >
                  {isComplete ? (
                    <Check className="size-3.5" aria-hidden="true" />
                  ) : (
                    step.id
                  )}
                </span>
                {index < model.steps.length - 1 ? (
                  <span
                    className="hidden h-px flex-1 bg-border sm:block"
                    aria-hidden="true"
                  />
                ) : null}
              </div>
              <p
                className={`min-w-0 pt-0.5 text-sm leading-6 sm:pe-2 ${
                  isCurrent
                    ? "font-semibold text-primary"
                    : isComplete
                      ? "font-medium text-text-primary"
                      : "text-text-secondary"
                }`}
              >
                {step.label}
              </p>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}