import { toFarsiNumber } from "../../utils/TofarsiNumber";

type Step = {
  label: string;
  state: "done" | "current" | "upcoming";
};

type ExpectationsFlowStepsProps = {
  steps: Step[];
  className?: string;
};

export function ExpectationsFlowSteps({
  steps,
  className = "",
}: ExpectationsFlowStepsProps) {
  return (
    <ol
      className={`flex flex-wrap gap-2 sm:gap-3 ${className}`}
      aria-label="مراحل جریان کار"
    >
      {steps.map((step, index) => (
        <li
          key={step.label}
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium sm:text-xs ${
            step.state === "current"
              ? "bg-primary text-white"
              : step.state === "done"
                ? "bg-primary/15 text-primary"
                : "bg-background text-text-secondary ring-1 ring-border"
          }`}
          aria-current={step.state === "current" ? "step" : undefined}
        >
          <span className="opacity-80" aria-hidden="true">
            {toFarsiNumber(String(index + 1))}
          </span>
          {step.label}
        </li>
      ))}
    </ol>
  );
}