import { CheckCircle2, LoaderCircle } from "lucide-react";
import { Button } from "../ui/Button";
import { Link } from "react-router";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import type { StructureStepCompletion } from "../../hooks/useStructureStepCompletion";
import type { StructureStepId } from "./structureStepSearchParams";

export type { StructureStepId } from "./structureStepSearchParams";

const steps: { id: StructureStepId; label: string; hint: string }[] = [
  {
    id: "overview",
    label: "نمای یکپارچه",
    hint: "درخت واحدها و پست‌ها با اشخاص",
  },
  {
    id: "units",
    label: "واحدهای سازمانی",
    hint: "سلسلهٔ عمودی واحدها (والد–فرزند)",
  },
  {
    id: "positions",
    label: "پست‌ها",
    hint: "واحد + پست بالادست (سلسلهٔ مدیریتی)",
  },
  {
    id: "jobs",
    label: "مشاغل",
    hint: "انواع و سطوح پایه، سپس ثبت شغل",
  },
  {
    id: "links",
    label: "ارتباط پست–شغل",
    hint: "جفت‌های مجاز برای انتساب کارمند",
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
      <p className="text-xs leading-5 text-text-secondary">
        ترتیب کار: ابتدا واحد و درخت آن، سپس پست در واحد، مشاغل، و در پایان ارتباط
        پست–شغل. بعد از این بخش به{" "}
        <Link to="/expectations" className="font-semibold text-primary hover:underline">
          مدیریت عملکرد و شایستگی
        </Link>{" "}
        بروید.
      </p>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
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