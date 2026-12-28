import { ChevronLeft, TrendingUp } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";
import type { ParticipationPageTab } from "./participationViewPersistence";
import { listDevelopmentPlanSummaries } from "../../../evaluation/developmentPlanApi";

type Props = {
  companyId: string;
  onOpenTab: (tab: ParticipationPageTab) => void;
};

export function ParticipationEvaluateeAnalysisEntryCards({
  companyId,
  onOpenTab,
}: Props) {
  const summariesQuery = useQuery({
    queryKey: ["evaluation", companyId, "development-plan-summaries"],
    queryFn: () => listDevelopmentPlanSummaries(companyId),
    enabled: Boolean(companyId),
  });

  const count = summariesQuery.data?.length ?? 0;
  const primaryTitle =
    summariesQuery.data?.[0]?.cycleTitle ?? "برنامه‌های توسعه فردی";

  if (count === 0 && !summariesQuery.isLoading) {
    return null;
  }

  if (summariesQuery.isLoading && count === 0) {
    return null;
  }

  return (
    <div className="grid gap-3">
      <button
        type="button"
        onClick={() => onOpenTab("development-plans")}
        className="flex w-full items-center gap-3 rounded-xl border border-border/80 bg-surface/80 px-4 py-3 text-start transition-colors hover:border-primary/30 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <TrendingUp className="size-5" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-baseline gap-2">
            <span className="text-sm font-bold text-text-primary">{primaryTitle}</span>
            {count > 0 ? (
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                {toFarsiNumber(String(count))} دوره
              </span>
            ) : null}
          </span>
          <span className="mt-1 block text-xs text-text-secondary">
            برنامه‌های درخواست‌شده؛ از «کارهای من» هم می‌توانید درخواست دهید
          </span>
        </span>
        <ChevronLeft className="size-4 shrink-0 text-text-secondary" aria-hidden="true" />
      </button>
    </div>
  );
}