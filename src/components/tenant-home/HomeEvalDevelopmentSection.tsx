import { FileCheck, ListChecks, UserRound } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { TenantHomeOverview } from "../../tenant-home/types";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import { homeDashboardSectionMutedClass } from "./homeDashboardLayout";

type HomeEvalDevelopmentSectionProps = {
  totals: TenantHomeOverview["evaluationTotals"];
};

export function HomeEvalDevelopmentSection({
  totals,
}: HomeEvalDevelopmentSectionProps) {
  return (
    <section
      aria-labelledby="eval-totals-title"
      className={homeDashboardSectionMutedClass}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="eval-totals-title" className="text-base font-semibold text-text-primary">
          عملکرد و توسعه
        </h2>
        <p className="text-xs text-text-muted">{totals.scopeLabel}</p>
      </div>
      <p className="mt-1 text-xs text-text-secondary">
        آمار تجمیعی کل شرکت تا امروز.
      </p>

      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <EvalStatCard
          icon={UserRound}
          label="خودارزیابی انجام‌شده"
          hint="ارسال‌شده یا تحلیل‌شده"
          value={totals.selfAssessmentsSubmitted}
        />
        <EvalStatCard
          icon={FileCheck}
          label="ارزیابی نهایی"
          hint="نتیجه منتشرشده"
          value={totals.finalResultsPublished}
        />
        <EvalStatCard
          icon={ListChecks}
          label="اقدامات توسعه"
          hint="آیتم برنامه توسعه در شرکت"
          value={totals.developmentActionItems}
        />
      </div>
    </section>
  );
}

function EvalStatCard({
  icon: Icon,
  label,
  hint,
  value,
}: {
  icon: LucideIcon;
  label: string;
  hint: string;
  value: number;
}) {
  return (
    <div className="flex flex-col rounded-xl bg-background/25 p-3">
      <Icon className="size-4 shrink-0 text-primary" aria-hidden />
      <p className="mt-2 text-xl font-bold tabular-nums text-text-primary">
        {toFarsiNumber(String(value))}
      </p>
      <p className="mt-1 text-xs font-medium text-text-primary">{label}</p>
      <p className="mt-0.5 text-[11px] text-text-muted">{hint}</p>
    </div>
  );
}