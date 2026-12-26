import { Check, Circle } from "lucide-react";
import { Link } from "react-router";
import type { EvaluationPhaseTimelineItem } from "../../evaluation/api";
import {
  assignmentWorkspaceHref,
  isTimelinePhaseNavigable,
} from "./evaluationAssignmentWorkspace";
import {
  evaluationPhaseTimelineStatusLabel,
  evaluationPhaseLabel,
  formatPersianDateTime,
  formatRemainingDuration,
  phaseStatusBadgeClass,
  resolveTimelineVisualStatus,
} from "../../evaluation/evaluationParticipationDisplay";

type EvaluationPhaseTimelineProps = {
  phases: EvaluationPhaseTimelineItem[];
  compact?: boolean;
  currentPhase?: "INITIAL" | "DURING" | "FINAL" | null;
  /** When set, open/completed/expired steps link to the assignment workspace tab. */
  assignmentId?: string;
};

export function EvaluationPhaseTimeline({
  phases,
  compact = false,
  currentPhase = null,
  assignmentId,
}: EvaluationPhaseTimelineProps) {
  if (compact) {
    return (
      <ol className="space-y-2" aria-label="مراحل ارزیابی">
        {phases.map((phase) => {
          const visualStatus = resolveTimelineVisualStatus(phase, currentPhase);
          return (
            <CompactPhaseRow
              key={phase.phase}
              phase={phase}
              visualStatus={visualStatus}
              href={
                assignmentId && isTimelinePhaseNavigable(visualStatus)
                  ? assignmentWorkspaceHref(assignmentId, phase.phase)
                  : null
              }
            />
          );
        })}
      </ol>
    );
  }

  return (
    <ol className="space-y-0" aria-label="مراحل ارزیابی">
      {phases.map((phase, index) => {
        const visualStatus = resolveTimelineVisualStatus(phase, currentPhase);
        const nextVisual =
          index < phases.length - 1
            ? resolveTimelineVisualStatus(phases[index + 1], currentPhase)
            : null;
        const connectorDone = visualStatus === "COMPLETED";
        const isLast = index === phases.length - 1;
        const remaining = formatRemainingDuration(phase.remainingMs);
        const href =
          assignmentId && isTimelinePhaseNavigable(visualStatus)
            ? assignmentWorkspaceHref(assignmentId, phase.phase)
            : null;
        const body = (
          <>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-text-primary">
                  {evaluationPhaseLabel(phase.phase)}
                </p>
                <p className="mt-1 text-xs leading-5 text-text-secondary">
                  {formatPersianDateTime(phase.opensAt)} —{" "}
                  {formatPersianDateTime(phase.closesAt)}
                </p>
              </div>
              <span
                className={`inline-flex shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${phaseStatusBadgeClass(visualStatus)}`}
              >
                {evaluationPhaseTimelineStatusLabel(phase, visualStatus)}
              </span>
            </div>
            {visualStatus === "OPEN" && remaining ? (
              <p className="mt-2 text-xs font-medium text-primary">
                {remaining}
              </p>
            ) : null}
            {visualStatus === "COMPLETED" && phase.closedAt ? (
              <p className="mt-2 text-xs text-text-secondary">
                تکمیل: {formatPersianDateTime(phase.closedAt)}
              </p>
            ) : null}
            {visualStatus === "EXPIRED" ? (
              <p className="mt-2 text-xs leading-5 text-danger">
                {phase.expiredReason ??
                  "این مرحله در مهلت مقرر انجام نشده و ارزیابی بسته شده است."}
              </p>
            ) : null}
          </>
        );

        return (
          <li key={phase.phase} className="relative flex gap-3">
            <div className="flex w-9 shrink-0 flex-col items-center">
              <StepIndicator status={visualStatus} />
              {!isLast ? (
                <span
                  className={`my-1 w-0.5 flex-1 min-h-[2rem] rounded-full ${
                    connectorDone && nextVisual !== "PENDING"
                      ? "bg-success/70"
                      : "bg-border/80"
                  }`}
                  aria-hidden="true"
                />
              ) : null}
            </div>
            <div className="min-w-0 flex-1 pb-6 pt-0.5">
              {href ? (
                <Link
                  to={href}
                  className="-m-2 block rounded-xl p-2 transition-colors hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                  aria-label={`ورود به ${evaluationPhaseLabel(phase.phase)}`}
                >
                  {body}
                </Link>
              ) : (
                body
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function StepIndicator({
  status,
}: {
  status: ReturnType<typeof resolveTimelineVisualStatus>;
}) {
  if (status === "COMPLETED") {
    return (
      <span
        className="flex size-8 items-center justify-center rounded-full bg-success text-white shadow-sm"
        aria-hidden="true"
      >
        <Check className="size-4" strokeWidth={2.5} />
      </span>
    );
  }
  if (status === "OPEN") {
    return (
      <span
        className="flex size-8 items-center justify-center rounded-full border-2 border-primary bg-primary/15 text-primary"
        aria-hidden="true"
      >
        <Circle className="size-2.5 fill-current" />
      </span>
    );
  }
  if (status === "EXPIRED") {
    return (
      <span
        className="flex size-8 items-center justify-center rounded-full border-2 border-danger/50 bg-danger/10 text-danger text-xs font-bold"
        aria-hidden="true"
      >
        !
      </span>
    );
  }
  return (
    <span
      className="flex size-8 items-center justify-center rounded-full border-2 border-border bg-surface text-text-secondary"
      aria-hidden="true"
    >
      <Circle className="size-2.5 opacity-40" />
    </span>
  );
}

function CompactPhaseRow({
  phase,
  visualStatus,
  href,
}: {
  phase: EvaluationPhaseTimelineItem;
  visualStatus: ReturnType<typeof resolveTimelineVisualStatus>;
  href: string | null;
}) {
  const remaining = formatRemainingDuration(phase.remainingMs);
  const inner = (
    <>
      <StepIndicator status={visualStatus} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-text-primary">
            {evaluationPhaseLabel(phase.phase)}
          </p>
          <span
            className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${phaseStatusBadgeClass(visualStatus)}`}
          >
            {evaluationPhaseTimelineStatusLabel(phase, visualStatus)}
          </span>
        </div>
        {visualStatus === "OPEN" && remaining ? (
          <p className="mt-1 text-xs text-primary">{remaining}</p>
        ) : null}
      </div>
    </>
  );

  if (href) {
    return (
      <li>
        <Link
          to={href}
          className="flex gap-3 rounded-xl border border-border bg-background/60 p-3 transition-colors hover:border-primary/30 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
          aria-label={`ورود به ${evaluationPhaseLabel(phase.phase)}`}
        >
          {inner}
        </Link>
      </li>
    );
  }

  return (
    <li className="flex gap-3 rounded-xl border border-border bg-background/60 p-3">
      {inner}
    </li>
  );
}