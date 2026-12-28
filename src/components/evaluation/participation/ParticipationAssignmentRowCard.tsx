import { Clock3 } from "lucide-react";
import { Link } from "react-router";
import type { EvaluationParticipationAssignment } from "../../../evaluation/api";
import {
  currentPhaseWindow,
  evaluationAssignmentStatusLabel,
  evaluationPhaseLabel,
  formatAssignmentCloseReasonDetail,
  formatPersianDateTime,
  formatRemainingDuration,
  participationAssignmentRowTrackingHint,
  participationAssignmentSubject,
  participationParticipationStatusLabel,
  shouldShowParticipationRowDeadlineMeta,
} from "../../../evaluation/evaluationParticipationDisplay";
import { evaluationRelationshipLabels } from "../../../evaluation/evaluationRelationshipLabels";
import type { ParticipationActionState } from "../../../evaluation/participationActionPolicy";
import type { ParticipationCartableView } from "./participationViewPersistence";
import {
  participationAssignmentWorkspaceHref,
  participationDisplayCtaForRow,
  participationWorkspaceLinkFromState,
} from "./participationAssignmentWorkspace";
import {
  isDevelopmentPlanParticipationAction,
  participationDevelopmentPlanHref,
} from "./participationDevelopmentPlanNav";

export type ParticipationRowCounterparty = "EVALUATEE" | "EVALUATOR";

export function ParticipationAssignmentRowCard({
  assignment,
  counterparty,
  emphasizeCycle: _emphasizeCycle,
  trackingHint,
  actionState,
  cartableView,
  compact,
  highlightUrgent,
  lens,
  archiveDetailExpanded,
}: {
  assignment: EvaluationParticipationAssignment;
  counterparty?: ParticipationRowCounterparty;
  emphasizeCycle?: boolean;
  trackingHint?: string;
  actionState?: ParticipationActionState;
  cartableView?: ParticipationCartableView;
  compact?: boolean;
  highlightUrgent?: boolean;
  lens: "evaluatee" | "evaluator";
  archiveDetailExpanded?: boolean;
}) {
  const phaseLabel = evaluationPhaseLabel(assignment.currentPhase);
  const remaining =
    assignment.status === "CLOSED"
      ? null
      : formatRemainingDuration(assignment.currentPhaseRemainingMs);
  const currentWindow = currentPhaseWindow(assignment);

  const subject = participationAssignmentSubject(assignment, counterparty);
  const participationStatus = participationParticipationStatusLabel(
    assignment,
    lens,
    actionState,
  );
  const assignmentStatusLabel = evaluationAssignmentStatusLabel(
    assignment.status,
  );

  const isUrgent =
    highlightUrgent &&
    actionState?.actionBucket === "ACTION_REQUIRED" &&
    (actionState.overdue || assignment.phaseOverdue);

  const displayHint = participationAssignmentRowTrackingHint(assignment, {
    trackingHint,
    actionHint: actionState?.hintFa,
  });
  const showDeadlineMeta = shouldShowParticipationRowDeadlineMeta(
    assignment,
    displayHint,
    compact,
  );

  const relationshipLabel = assignment.relationship
    ? (evaluationRelationshipLabels[assignment.relationship] ??
      assignment.relationship)
    : null;

  const shellClass = compact
    ? `rounded-lg border p-3 ${
        isUrgent
          ? "border-danger/45 bg-danger/5"
          : "border-border bg-background/40"
      }`
    : `rounded-xl border p-4 ${
        isUrgent
          ? "border-danger/45 bg-danger/5"
          : "border-border bg-background/40"
      }`;

  const showArchiveCloseBlock =
    assignment.status === "CLOSED" &&
    archiveDetailExpanded &&
    !compact;

  return (
    <article className={shellClass}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1 space-y-2">
          <div>
            <h3 className="text-sm font-semibold text-text-primary">
              {subject.headline}
              {relationshipLabel ? (
                <span className="ms-2 text-xs font-normal text-text-secondary">
                  · {relationshipLabel}
                </span>
              ) : null}
            </h3>
            {subject.cycleLine ? (
              <p className="mt-0.5 text-xs text-text-secondary">
                {subject.cycleLine}
              </p>
            ) : null}
          </div>

          <p className="text-xs font-semibold text-primary">
            {participationStatus}
          </p>

          <div className="text-xs text-text-secondary">
            <p>
              مرحله: {phaseLabel}
              <span className="text-text-secondary/80">
                {" "}
                · وضعیت تخصیص: {assignmentStatusLabel}
              </span>
            </p>
            {showDeadlineMeta ? (
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                {currentWindow ? (
                  <span className="inline-flex items-center gap-1">
                    <Clock3 className="size-3.5" aria-hidden="true" />
                    مهلت: {formatPersianDateTime(currentWindow.closesAt)}
                  </span>
                ) : null}
                {remaining ? (
                  <span
                    className={
                      assignment.phaseOverdue
                        ? "font-semibold text-danger"
                        : "text-primary"
                    }
                  >
                    {remaining}
                  </span>
                ) : null}
              </p>
            ) : null}
          </div>

          {displayHint ? (
            <p className="text-xs leading-5 text-text-primary">{displayHint}</p>
          ) : null}

          {showArchiveCloseBlock ? (
            <p className="text-xs text-danger">
              {assignment.failedPhase
                ? `مرحله انجام‌نشده: ${evaluationPhaseLabel(assignment.failedPhase)}`
                : null}
              {formatAssignmentCloseReasonDetail(
                assignment.closeReason,
                assignment.closeReasonDetail,
              )
                ? ` — ${formatAssignmentCloseReasonDetail(assignment.closeReason, assignment.closeReasonDetail)}`
                : null}
              {assignment.closedAt
                ? ` · بسته‌شده: ${formatPersianDateTime(assignment.closedAt)}`
                : null}
            </p>
          ) : null}
        </div>

        <ParticipationAssignmentWorkspaceLink
          assignment={assignment}
          actionState={actionState}
          cartableView={cartableView}
          compact={compact}
        />
      </div>
    </article>
  );
}

function ParticipationAssignmentWorkspaceLink({
  assignment,
  actionState,
  cartableView,
  compact,
}: {
  assignment: EvaluationParticipationAssignment;
  actionState?: ParticipationActionState;
  cartableView?: ParticipationCartableView;
  compact?: boolean;
}) {
  const { tab } = participationWorkspaceLinkFromState(assignment, actionState);
  const cta = participationDisplayCtaForRow(assignment, actionState);
  const heightClass = compact ? "h-9 px-3 text-xs" : "h-10 px-4 text-sm";
  const href = isDevelopmentPlanParticipationAction(actionState?.nextAction)
    ? participationDevelopmentPlanHref(assignment.id)
    : participationAssignmentWorkspaceHref(assignment.id, tab, {
        cartableView,
      });
  return (
    <Link
      to={href}
      className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-white hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${heightClass}`}
    >
      {cta}
      <span aria-hidden="true">←</span>
    </Link>
  );
}