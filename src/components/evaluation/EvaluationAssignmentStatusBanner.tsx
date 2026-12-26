import type { EvaluationAssignment } from "../../evaluation/api";
import { EvaluationPhaseTimeline } from "./EvaluationPhaseTimeline";
import {
  formatPersianDateTime,
  timelineFromAssignment,
} from "../../evaluation/evaluationParticipationDisplay";

type Props = {
  assignment: EvaluationAssignment & {
    cycle?: { status?: string; name?: string };
    phaseTimeline?: ReturnType<typeof timelineFromAssignment>;
    failedPhase?: "INITIAL" | "DURING" | "FINAL" | null;
    phases?: {
      phase: "INITIAL" | "DURING" | "FINAL";
      status: string;
      opensAt: string;
      closesAt: string;
      closedAt: string | null;
      id: string;
    }[];
  };
};

export function EvaluationAssignmentStatusBanner({ assignment }: Props) {
  const timeline = timelineFromAssignment(
    assignment as Parameters<typeof timelineFromAssignment>[0],
  );
  const isClosed = assignment.status === "CLOSED";

  return (
    <section className="rounded-xl border border-border/80 bg-background/40 px-3 py-3 sm:px-4">
      {isClosed && assignment.closedAt ? (
        <p className="text-xs text-text-secondary">
          بسته‌شدن تخصیص: {formatPersianDateTime(assignment.closedAt)}
        </p>
      ) : (
        <p className="text-xs font-semibold text-text-secondary">
          جزئیات مهلت هر فاز
        </p>
      )}
      <div className={isClosed && assignment.closedAt ? "mt-2" : "mt-2"}>
        <EvaluationPhaseTimeline
          phases={timeline}
          compact
          currentPhase={assignment.currentPhase}
          assignmentId={assignment.id}
        />
      </div>
    </section>
  );
}