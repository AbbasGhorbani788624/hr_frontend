import type { EvaluationAssignment } from "../../evaluation/api";
import { EvaluationPhaseTimeline } from "./EvaluationPhaseTimeline";
import {
  evaluationAssignmentStatusLabel,
  evaluationCycleStatusLabel,
  evaluationPhaseLabel,
  formatAssignmentCloseReasonDetail,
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
    <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-text-primary">وضعیت ارزیابی</h2>
        <span className="text-xs font-semibold text-text-secondary">
          {evaluationAssignmentStatusLabel(assignment.status)}
        </span>
      </div>
      <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
        {assignment.cycle?.name ? (
          <span>
            دوره:{" "}
            <span className="font-medium text-text-primary">
              {assignment.cycle.name}
            </span>
            {assignment.cycle.status
              ? ` (${evaluationCycleStatusLabel(assignment.cycle.status)})`
              : ""}
          </span>
        ) : null}
        <span>
          مرحله جاری:{" "}
          <span className="font-medium text-text-primary">
            {evaluationPhaseLabel(assignment.currentPhase)}
          </span>
        </span>
      </dl>
      {isClosed ? (
        <div
          className="mt-3 rounded-xl border border-danger/30 bg-danger/5 p-3 text-xs leading-6 text-danger"
          role="alert"
        >
          <p className="font-semibold">این ارزیابی بسته شده است.</p>
          {assignment.failedPhase ? (
            <p className="mt-1">
              مرحله انجام‌نشده: {evaluationPhaseLabel(assignment.failedPhase)}
            </p>
          ) : null}
          {formatAssignmentCloseReasonDetail(
            assignment.closeReason,
            assignment.closeReasonDetail,
          ) ? (
            <p className="mt-1">
              علت:{" "}
              {formatAssignmentCloseReasonDetail(
                assignment.closeReason,
                assignment.closeReasonDetail,
              )}
            </p>
          ) : null}
          {assignment.closedAt ? (
            <p className="mt-1">
              زمان بسته‌شدن: {formatPersianDateTime(assignment.closedAt)}
            </p>
          ) : null}
          <p className="mt-2 text-text-secondary">
            ثبت یا تغییر پاسخ در مراحل منقضی‌شده امکان‌پذیر نیست؛ سوابق
            قبلی فقط برای مشاهده است.
          </p>
        </div>
      ) : null}
      <div className="mt-4">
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