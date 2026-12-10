import { getAssignmentDisplayStatus } from "./positionAssignmentUi";
import type { PositionAssignment } from "./positionProfileSchema";

const toneClasses = {
  success: "border-success/30 bg-success/10 text-success",
  warning: "border-warning/30 bg-warning/10 text-text-primary",
  neutral: "border-border bg-background text-text-primary",
  danger: "border-danger/30 bg-danger/10 text-danger",
  muted: "border-border bg-background text-text-secondary",
} as const;

export function PositionAssignmentStatusBadge({
  assignment,
  archived = false,
}: {
  assignment: PositionAssignment;
  archived?: boolean;
}) {
  const display = getAssignmentDisplayStatus(assignment, { archived });

  return (
    <span
      className={`inline-flex max-w-full flex-col gap-0.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${toneClasses[display.tone]}`}
    >
      <span>{display.label}</span>
      {display.hint ? (
        <span className="text-[0.65rem] font-normal text-text-secondary">
          {display.hint}
        </span>
      ) : null}
    </span>
  );
}