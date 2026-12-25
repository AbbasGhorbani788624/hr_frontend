import { Clock3 } from "lucide-react";
import { Link } from "react-router";
import type { EvaluationParticipationAssignment } from "../../../evaluation/api";
import {
  assignmentStatusBadgeClass,
  currentPhaseWindow,
  evaluationAssignmentStatusLabel,
  evaluationCycleStatusLabel,
  evaluationPhaseLabel,
  formatAssignmentCloseReasonDetail,
  formatPersianDateTime,
  formatRemainingDuration,
} from "../../../evaluation/evaluationParticipationDisplay";
import { evaluationRelationshipLabels } from "../../../evaluation/evaluationRelationshipLabels";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";
import {
  participationAssignmentCta,
  participationAssignmentTab,
} from "./participationAssignmentWorkspace";

export type ParticipationRowCounterparty = "EVALUATEE" | "EVALUATOR";

export function ParticipationAssignmentRowCard({
  assignment,
  counterparty,
  emphasizeCycle,
}: {
  assignment: EvaluationParticipationAssignment;
  /** When EVALUATEE, title shows evaluatee name (evaluator role). When EVALUATOR, shows evaluator if present. */
  counterparty?: ParticipationRowCounterparty;
  /** For evaluator inbox: show cycle name under the person title. */
  emphasizeCycle?: boolean;
}) {
  const phaseLabel = evaluationPhaseLabel(assignment.currentPhase);
  const remaining =
    assignment.status === "CLOSED"
      ? null
      : formatRemainingDuration(assignment.currentPhaseRemainingMs);
  const currentWindow = currentPhaseWindow(assignment);

  let title = assignment.cycle?.name ?? "دوره مدیریت عملکرد";
  if (counterparty === "EVALUATEE" && assignment.evaluatee?.name) {
    title = assignment.evaluatee.name;
  } else if (counterparty === "EVALUATOR") {
    const evaluatorLabel =
      assignment.evaluatorEmployee?.name ??
      assignment.evaluatorExternal?.displayName ??
      null;
    if (evaluatorLabel) {
      title = evaluatorLabel;
    }
  }

  return (
    <article className="rounded-xl border border-border bg-background/40 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <div className="min-w-0">
              <h3 className="font-semibold text-text-primary">{title}</h3>
              {emphasizeCycle && counterparty === "EVALUATEE" && assignment.cycle?.name ? (
                <p className="mt-0.5 text-sm font-medium text-primary">
                  {assignment.cycle.name}
                  {assignment.cycle.cycleNumber != null
                    ? ` · دوره ${toFarsiNumber(String(assignment.cycle.cycleNumber))}`
                    : ""}
                </p>
              ) : null}
            </div>
            {assignment.relationship ? (
              <span className="rounded-full bg-primary-light/30 px-2 py-0.5 text-xs text-primary">
                {evaluationRelationshipLabels[assignment.relationship] ??
                  assignment.relationship}
              </span>
            ) : null}
            <span
              className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${assignmentStatusBadgeClass(assignment.status)}`}
            >
              {evaluationAssignmentStatusLabel(assignment.status)}
            </span>
          </div>
          <p className="mt-1 text-xs text-text-secondary">
            {!emphasizeCycle ? (
              <>
                دوره {toFarsiNumber(String(assignment.cycle?.cycleNumber ?? "—"))} ·
                {counterparty && assignment.cycle?.name
                  ? ` ${assignment.cycle.name} ·`
                  : ""}{" "}
              </>
            ) : null}
            مرحله: {phaseLabel}
            {assignment.cycle?.status
              ? ` · وضعیت دوره: ${evaluationCycleStatusLabel(assignment.cycle.status)}`
              : ""}
          </p>
          {assignment.status === "CLOSED" ? (
            <p className="mt-2 text-xs text-danger">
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
          ) : (
            <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-secondary">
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
              {assignment.phaseOverdue ? (
                <span className="font-semibold text-danger">
                  مهلت گذشته — در انتظار پردازش سیستم
                </span>
              ) : null}
            </p>
          )}
        </div>
        <ParticipationAssignmentWorkspaceLink assignment={assignment} />
      </div>
    </article>
  );
}

function ParticipationAssignmentWorkspaceLink({
  assignment,
}: {
  assignment: EvaluationParticipationAssignment;
}) {
  const tab = participationAssignmentTab(assignment);
  const cta = participationAssignmentCta(assignment, tab);
  return (
    <Link
      to={`/evaluation/assignments/${encodeURIComponent(assignment.id)}?tab=${tab}`}
      className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
    >
      {cta}
      <span aria-hidden="true">←</span>
    </Link>
  );
}