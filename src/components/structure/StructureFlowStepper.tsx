import { Check, CheckCircle2, LoaderCircle } from "lucide-react";
import { Button } from "../ui/Button";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import type { StructureStepCompletion } from "../../hooks/useStructureStepCompletion";
import type { StructureStepId } from "./structureStepSearchParams";

export type { StructureStepId } from "./structureStepSearchParams";

export type StructureFlowStepperVariant = "live" | "draft";

type StepDef = {
  id: StructureStepId;
  label: string;
  hint: string;
};

const liveSteps: StepDef[] = [
  {
    id: "units",
    label: "واحدهای سازمانی",
    hint: "درخت واحدها — بدون انتساب پست",
  },
  {
    id: "jobs",
    label: "مشاغل",
    hint: "انواع و سطوح پایه، سپس ثبت شغل",
  },
  {
    id: "positions",
    label: "پست‌ها",
    hint: "تعریف پست و اتصال به واحد",
  },
  {
    id: "assignments",
    label: "انتساب کارکنان",
    hint: "پست و شغل برای افراد موجود شرکت",
  },
  {
    id: "overview",
    label: "نمای یکپارچه",
    hint: "درخت واحدها و پست‌ها با اشخاص",
  },
  {
    id: "versions",
    label: "تاریخچه نسخه‌ها",
    hint: "پیش‌نویس، مقایسه، انتشار",
  },
];

const draftSteps: StepDef[] = [
  {
    id: "units",
    label: "واحدهای سازمانی",
    hint: "قدم ۱",
  },
  {
    id: "jobs",
    label: "مشاغل",
    hint: "قدم ۲",
  },
  {
    id: "positions",
    label: "پست‌های سازمانی",
    hint: "قدم ۳",
  },
  {
    id: "assignments",
    label: "انتساب کارکنان",
    hint: "قدم ۴",
  },
  {
    id: "overview",
    label: "بررسی ساختار",
    hint: "قدم ۵",
  },
];

type StructureFlowStepperProps = {
  active: StructureStepId;
  onSelect: (id: StructureStepId) => void;
  completion?: StructureStepCompletion;
  completionLoading?: boolean;
  variant?: StructureFlowStepperVariant;
  exitLink?: { label: string; onClick: () => void };
};

export function StructureFlowStepper(props: StructureFlowStepperProps) {
  if (props.variant === "draft") {
    return <DraftStructureFlowStepper {...props} />;
  }
  return <LiveStructureFlowStepper {...props} />;
}

/** استپر کارت‌محور ساختار عملیاتی (صفحه /structure) — همان ظاهر قبلی */
function LiveStructureFlowStepper({
  active,
  onSelect,
  completion,
  completionLoading = false,
}: StructureFlowStepperProps) {
  const steps = liveSteps;
  const activeIndex = steps.findIndex((s) => s.id === active);

  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {steps.map((step, index) => {
          const isActive = step.id === active;
          const isPast = index < activeIndex;
          const isDone = Boolean(completion?.[step.id]);
          return (
            <Button
              key={step.id}
              type="button"
              onClick={() => onSelect(step.id)}
              aria-current={isActive ? "step" : undefined}
              className={`relative w-full flex-col items-start justify-start gap-0 whitespace-normal rounded-xl border px-3 py-3 text-right transition-colors ${
                isActive
                  ? "border-primary bg-surface-selected shadow-sm"
                  : isDone
                    ? "border-success/40 bg-success/5"
                    : isPast
                      ? "border-border bg-surface"
                      : "border-border bg-surface hover:border-primary/20"
              }`}
            >
              <span className="flex w-full items-center justify-between gap-2">
                <span className="text-[10px] font-medium text-text-secondary">
                  {toFarsiNumber(String(index + 1))}
                </span>
                {completionLoading ? (
                  <LoaderCircle
                    className="size-4 shrink-0 animate-spin text-text-secondary"
                    aria-hidden="true"
                  />
                ) : isDone ? (
                  <CheckCircle2
                    className="size-4 shrink-0 text-success"
                    aria-label="تکمیل شده"
                  />
                ) : null}
              </span>
              <span className="mt-1 block text-sm font-bold text-text-primary">{step.label}</span>
              <span className="mt-1 block text-[10px] leading-4 text-text-secondary">
                {step.hint}
              </span>
            </Button>
          );
        })}
      </div>
    </div>
  );
}

/** استپر افقی طراحی پیش‌نویس (صفحه نسخه‌ها) */
function DraftStructureFlowStepper({
  active,
  onSelect,
  completion,
  completionLoading = false,
  exitLink,
}: StructureFlowStepperProps) {
  const steps = draftSteps;
  const activeIndex = Math.max(
    0,
    steps.findIndex((s) => s.id === active),
  );

  return (
    <div className="space-y-2">
      <nav aria-label="مراحل طراحی پیش‌نویس">
        <ol className="flex flex-wrap items-stretch gap-0 border-b border-border">
          {steps.map((step, index) => {
            const isActive = step.id === active;
            const isDone = Boolean(completion?.[step.id]);
            const stepNumber = index + 1;
            return (
              <li key={step.id} className="min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => onSelect(step.id)}
                  aria-current={isActive ? "step" : undefined}
                  className={`group relative flex w-full flex-col items-start gap-0.5 border-b-2 px-2 py-3 text-right transition-colors sm:px-3 ${
                    isActive
                      ? "border-primary bg-surface-selected"
                      : isDone
                        ? "border-transparent hover:bg-surface/80"
                        : "border-transparent hover:bg-surface/60"
                  }`}
                >
                  <span className="flex w-full items-center justify-between gap-2">
                    <span
                      className={`text-[10px] font-semibold tabular-nums ${
                        isActive ? "text-primary" : "text-text-secondary"
                      }`}
                    >
                      {toFarsiNumber(String(stepNumber))}
                    </span>
                    {completionLoading ? (
                      <LoaderCircle
                        className="size-3.5 shrink-0 animate-spin text-text-secondary"
                        aria-hidden
                      />
                    ) : isDone ? (
                      <Check className="size-3.5 shrink-0 text-success" aria-label="تکمیل شده" />
                    ) : null}
                  </span>
                  <span
                    className={`text-xs font-bold leading-5 sm:text-sm ${
                      isActive
                        ? "text-text-primary"
                        : "text-text-secondary group-hover:text-text-primary"
                    }`}
                  >
                    {step.label}
                  </span>
                  <span className="hidden text-[10px] leading-4 text-text-secondary sm:block">
                    {step.hint}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        <p className="mt-2 text-xs text-text-secondary sm:hidden">
          مرحله {toFarsiNumber(String(activeIndex + 1))} از {toFarsiNumber(String(steps.length))}:{" "}
          {steps[activeIndex]?.label}
        </p>
      </nav>
      {exitLink ? <DraftExitLink label={exitLink.label} onClick={exitLink.onClick} /> : null}
    </div>
  );
}

function DraftExitLink({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <div className="flex justify-end border-t border-border/60 pt-2">
     
    </div>
  );
}