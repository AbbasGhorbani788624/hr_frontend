import {
  WORKFLOW_STEPS,
  workflowStepperActiveIndex,
  type ApprovedPublishGateState,
} from "../../../lib/versionWorkflowUx";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";

export function VersionWorkflowStepper({
  version,
  publishGate = "idle",
}: {
  version: { status: string; isOperationalForCompany?: boolean };
  publishGate?: ApprovedPublishGateState;
}) {
  const activeIndex = workflowStepperActiveIndex(version);
  const publishBlocked =
    version.status === "APPROVED" && publishGate === "blocked";
  const publishPending =
    version.status === "APPROVED" &&
    (publishGate === "loading" || publishGate === "error");

  return (
    <nav aria-label="مراحل گردش کار نسخه" className="w-full">
      <ol className="flex flex-wrap items-center gap-1 text-xs sm:gap-0">
        {WORKFLOW_STEPS.map((step, index) => {
          const done = index < activeIndex;
          const current = index === activeIndex;
          const upcoming = index > activeIndex;
          const publishStepWarning =
            publishBlocked && step.id === "published" && upcoming;
          const publishStepMutedWarning =
            publishPending && step.id === "published" && upcoming;
          return (
            <li key={step.id} className="flex min-w-0 flex-1 items-center">
              <StepChip
                done={done}
                current={current}
                upcoming={upcoming}
                attention={publishStepWarning ? "warning" : publishStepMutedWarning ? "muted" : null}
                index={index}
                label={step.label}
              />
              {index < WORKFLOW_STEPS.length - 1 ? (
                <span
                  className={`mx-0.5 hidden h-px flex-1 sm:block ${
                    index < activeIndex
                      ? "bg-success/50"
                      : publishBlocked && index === activeIndex
                        ? "bg-warning/50"
                        : "bg-border"
                  }`}
                  aria-hidden
                />
              ) : null}
            </li>
          );
        })}
      </ol>
      <p className="mt-2 text-[11px] text-text-secondary sm:hidden">
        مرحله {toFarsiNumber(String(activeIndex + 1))} از {toFarsiNumber(String(WORKFLOW_STEPS.length))}
        : {WORKFLOW_STEPS[activeIndex]?.label}
      </p>
    </nav>
  );
}

function StepChip({
  done,
  current,
  upcoming,
  attention,
  index,
  label,
}: {
  done: boolean;
  current: boolean;
  upcoming: boolean;
  attention: "warning" | "muted" | null;
  index: number;
  label: string;
}) {
  let circleClass =
    current
      ? "border-primary bg-primary text-white"
      : done
        ? "border-success/60 bg-success/15 text-success"
        : "border-border bg-background text-text-secondary";

  if (attention === "warning" && upcoming) {
    circleClass = "border-warning bg-warning/15 text-warning";
  } else if (attention === "muted" && upcoming) {
    circleClass = "border-warning/40 bg-background text-text-secondary";
  }

  return (
    <div
      className="flex w-full min-w-0 flex-col items-center gap-1 px-0.5 sm:flex-1"
      aria-current={current ? "step" : undefined}
    >
      <span
        className={`flex size-7 shrink-0 items-center justify-center rounded-full border-2 text-[11px] font-bold ${circleClass}`}
      >
        {done ? "✓" : attention === "warning" ? "!" : toFarsiNumber(String(index + 1))}
      </span>
      <span
        className={`max-w-[4.5rem] truncate text-center text-[10px] font-semibold sm:max-w-none sm:text-xs ${
          current
            ? "text-primary"
            : attention === "warning"
              ? "text-warning"
              : upcoming
                ? "text-text-secondary"
                : "text-text-primary"
        }`}
      >
        {label}
      </span>
    </div>
  );
}