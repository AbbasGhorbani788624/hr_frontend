import { CheckCircle2, Circle, LoaderCircle, ArrowLeft } from "lucide-react";
import { Link } from "react-router";
import type { SetupStep } from "../../hooks/useSetupProgress";
import { toFarsiNumber } from "../../utils/TofarsiNumber";

type SetupStepListProps = {
  steps: SetupStep[];
  isLoading: boolean;
};

export function SetupStepList({ steps, isLoading }: SetupStepListProps) {
  if (isLoading) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-border bg-surface p-6 text-sm text-text-secondary">
        <LoaderCircle className="size-5 animate-spin text-primary" />
        در حال بررسی پیشرفت راه‌اندازی…
      </div>
    );
  }

  const nextStep = steps.find((step) => !step.done && !step.optional) ?? steps.find((step) => !step.done);

  return (
    <div className="space-y-4">
      {nextStep ? (
        <div className="rounded-2xl border border-primary/30 bg-primary-light/20 p-4">
          <p className="text-xs font-medium text-primary">قدم بعدی شما</p>
          <p className="mt-1 text-sm font-bold text-text-primary">{nextStep.title}</p>
          <p className="mt-1 text-xs leading-5 text-text-secondary">{nextStep.description}</p>
          <Link
            to={nextStep.to}
            className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
          >
            برو به این مرحله
            <ArrowLeft className="size-4" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="rounded-2xl border border-success/30 bg-success/5 p-4 text-sm text-text-primary">
          همهٔ مراحل اصلی راه‌اندازی تکمیل شده است. می‌توانید پروفایل کارمندان را در
          بخش کارکنان بررسی کنید.
        </div>
      )}

      <ol className="space-y-2">
        {steps.map((step) => (
          <li
            key={step.id}
            className="flex items-start gap-3 rounded-xl border border-border bg-surface px-4 py-3"
          >
            {step.done ? (
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" aria-hidden="true" />
            ) : (
              <Circle className="mt-0.5 size-5 shrink-0 text-text-secondary" aria-hidden="true" />
            )}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-text-secondary">
                  {toFarsiNumber(String(step.order))}
                </span>
                <span className="text-sm font-semibold text-text-primary">{step.title}</span>
                {step.optional ? (
                  <span className="rounded-md bg-background px-2 py-0.5 text-[10px] text-text-secondary">
                    توصیه‌شده
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-xs leading-5 text-text-secondary">{step.description}</p>
            </div>
            {!step.done ? (
              <Link
                to={step.to}
                className="shrink-0 text-xs font-semibold text-primary hover:underline"
              >
                شروع
              </Link>
            ) : null}
          </li>
        ))}
      </ol>
    </div>
  );
}