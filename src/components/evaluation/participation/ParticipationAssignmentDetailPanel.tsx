import { Link } from "react-router";
import { EvaluationPhaseTimeline } from "../EvaluationPhaseTimeline";
import type { EvaluationParticipationAssignment } from "../../../evaluation/api";
import {
  participationLensFromRole,
  resolveParticipationAction,
} from "../../../evaluation/participationActionPolicy";
import {
  assignmentStatusBadgeClass,
  currentPhaseWindow,
  evaluationAssignmentStatusLabel,
  evaluationCycleStatusLabel,
  evaluationPhaseLabel,
  formatAssignmentCloseReasonDetail,
  formatPersianDateTime,
  formatRemainingDuration,
  timelineFromAssignment,
} from "../../../evaluation/evaluationParticipationDisplay";
import { evaluationRelationshipLabels } from "../../../evaluation/evaluationRelationshipLabels";
import {
  participationAssignmentWorkspaceHref,
  participationWorkspaceLinkFromState,
} from "./participationAssignmentWorkspace";
import type { ParticipationCartableView } from "./participationViewPersistence";

export function ParticipationAssignmentDetailPanel({
  assignment,
  subtitle,
}: {
  assignment: EvaluationParticipationAssignment;
  subtitle?: string;
}) {
  const currentWindow = currentPhaseWindow(assignment);
  const remaining =
    assignment.status === "CLOSED"
      ? null
      : formatRemainingDuration(assignment.currentPhaseRemainingMs);

  const lens = participationLensFromRole(assignment.participationRole);
  const actionState =
    lens != null ? resolveParticipationAction(assignment, lens) : undefined;
  const cartableView: ParticipationCartableView | undefined =
    lens === "evaluatee" || lens === "evaluator" ? lens : undefined;
  const { tab, cta } = participationWorkspaceLinkFromState(
    assignment,
    actionState,
  );

  return (
    <article className="rounded-2xl border border-primary/20 bg-primary-light/10 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-text-primary">
            {assignment.cycle?.name ?? "دوره مدیریت عملکرد"}
          </p>
          {subtitle ? (
            <p className="mt-1 text-xs font-medium text-text-primary">{subtitle}</p>
          ) : null}
          {actionState?.hintFa ? (
            <p className="mt-1.5 text-xs font-medium text-primary">
              {actionState.hintFa}
            </p>
          ) : null}
          <p className="mt-1 text-xs text-text-secondary">
            {assignment.relationship
              ? `${evaluationRelationshipLabels[assignment.relationship] ?? assignment.relationship} · `
              : ""}
            وضعیت دوره: {evaluationCycleStatusLabel(assignment.cycle?.status)} ·
            وضعیت ارزیابی:{" "}
            <span
              className={`inline-flex rounded-full px-2 py-0.5 font-semibold ${assignmentStatusBadgeClass(assignment.status)}`}
            >
              {evaluationAssignmentStatusLabel(assignment.status)}
            </span>
          </p>
          {assignment.status === "CLOSED" && assignment.failedPhase ? (
            <p className="mt-2 text-xs text-danger">
              مرحله انجام‌نشده: {evaluationPhaseLabel(assignment.failedPhase)}
              {formatAssignmentCloseReasonDetail(
                assignment.closeReason,
                assignment.closeReasonDetail,
              )
                ? ` — ${formatAssignmentCloseReasonDetail(assignment.closeReason, assignment.closeReasonDetail)}`
                : null}
            </p>
          ) : null}
        </div>
        <Link
          to={participationAssignmentWorkspaceHref(
            assignment.id,
            tab,
            cartableView ? { cartableView } : undefined,
          )}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          {cta}
          <span aria-hidden="true">←</span>
        </Link>
      </div>
      <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <DetailMeta label="مرحله فعلی" value={evaluationPhaseLabel(assignment.currentPhase)} />
        <DetailMeta
          label="مهلت مرحله"
          value={
            currentWindow
              ? `${formatPersianDateTime(currentWindow.opensAt)} — ${formatPersianDateTime(currentWindow.closesAt)}`
              : "—"
          }
        />
        <DetailMeta
          label={assignment.status === "CLOSED" ? "زمان بسته‌شدن" : "زمان باقی‌مانده"}
          value={
            assignment.status === "CLOSED"
              ? formatPersianDateTime(assignment.closedAt)
              : (remaining ?? "—")
          }
          highlight={
            Boolean(remaining && assignment.phaseOverdue) &&
            assignment.status !== "PENDING"
          }
        />
      </dl>
      <div className="mt-5">
        <h3 className="text-sm font-semibold text-text-primary">مراحل ارزیابی</h3>
        <div className="mt-3">
          <EvaluationPhaseTimeline
            phases={timelineFromAssignment(assignment)}
            currentPhase={assignment.currentPhase}
            assignmentId={assignment.id}
          />
        </div>
      </div>
    </article>
  );
}

function DetailMeta({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="rounded-xl border border-border/60 bg-surface/80 p-3">
      <dt className="text-xs text-text-secondary">{label}</dt>
      <dd
        className={`mt-1 text-sm font-medium ${highlight ? "text-danger" : "text-text-primary"}`}
      >
        {value}
      </dd>
    </div>
  );
}