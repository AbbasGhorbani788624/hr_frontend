import type { DevelopmentPlan, DevelopmentPlanStatus } from "../../../evaluation/developmentPlanApi";
import { developmentPlanStatusLabel } from "../../../evaluation/developmentPlanDisplay";

const statusBadgeClass = (status: DevelopmentPlanStatus) => {
  switch (status) {
    case "FAILED":
      return "bg-danger/15 text-danger ring-danger/30";
    case "GENERATING_NARRATIVE":
    case "GENERATING_ACTIONS":
      return "bg-primary/15 text-primary ring-primary/30";
    case "NARRATIVE_READY":
      return "bg-primary/10 text-primary ring-primary/25";
    case "ACTIONS_DRAFT":
    case "LOCKED":
      return "bg-success/10 text-success ring-success/25";
    default:
      return "bg-surface text-text-secondary ring-border";
  }
};

export function DevelopmentPlanIdentityBar({
  plan,
}: {
  plan: Pick<DevelopmentPlan, "status"> & {
    assignment?: DevelopmentPlan["assignment"];
  };
}) {
  const cycleTitle = plan.assignment?.cycleTitle;
  const evaluatorName = plan.assignment?.evaluatorName;

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border/60 pb-4 text-sm text-text-secondary">
      {cycleTitle ? (
        <span>
          دوره:{" "}
          <span className="font-semibold text-text-primary">{cycleTitle}</span>
        </span>
      ) : null}
      {evaluatorName ? (
        <span>
          ارزیاب:{" "}
          <span className="font-semibold text-text-primary">{evaluatorName}</span>
        </span>
      ) : null}
      <span
        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${statusBadgeClass(plan.status)}`}
      >
        {developmentPlanStatusLabel(plan.status)}
      </span>
    </div>
  );
}