import {
  actionTimelineLabel,
  type ActionTimelineStatus,
} from "../../../evaluation/developmentPlanDisplay";

const badgeClass: Record<ActionTimelineStatus, string> = {
  on_track: "bg-success/15 text-success",
  at_risk: "bg-warning/15 text-warning",
  delayed: "bg-danger/15 text-danger",
  completed: "bg-primary/15 text-primary",
};

export function DevelopmentPlanTimelineBadge({
  status,
}: {
  status: ActionTimelineStatus;
}) {
  return (
    <span
      className={`inline-flex shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeClass[status]}`}
    >
      {actionTimelineLabel[status]}
    </span>
  );
}