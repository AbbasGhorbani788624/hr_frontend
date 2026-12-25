import { CheckCircle2, LoaderCircle } from "lucide-react";
import { Button } from "../ui/Button";
import { Link } from "react-router";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import type { StructureStepCompletion } from "../../hooks/useStructureStepCompletion";
import type { StructureStepId } from "./structureStepSearchParams";

export type { StructureStepId } from "./structureStepSearchParams";

const steps: { id: StructureStepId; label: string; hint: string }[] = [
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
    hint: "مشاهده، مقایسه و مبنای نسخه جدید",
  },
];

export function StructureFlowStepper({
  active,
  onSelect,
  completion,
  completionLoading = false,
}: {
  active: StructureStepId;
  onSelect: (id: StructureStepId) => void;
  completion?: StructureStepCompletion;
  completionLoading?: boolean;
}) {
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
                  ? "border-primary bg-primary-light/30 shadow-sm"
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
                    aria-label="پایان دوره"
                  />
                ) : null}
              </span>
              <span className="mt-1 block text-sm font-bold text-text-primary">
                {step.label}
              </span>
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