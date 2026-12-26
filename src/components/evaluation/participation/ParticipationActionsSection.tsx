import { useEffect, useMemo, useState } from "react";
import type { EvaluationParticipationAssignment } from "../../../evaluation/api";
import {
  splitActiveByTracking,
  type ParticipationPolicyAssignment,
} from "../../../evaluation/participationCartablePartition";
import { resolveParticipationAction } from "../../../evaluation/participationActionPolicy";
import type { ParticipationCartableView } from "./participationViewPersistence";
import {
  getParticipationAssignmentsPageSize,
  sortParticipationActionRequiredByUrgency,
  sortParticipationWaitingByUrgency,
} from "../../../evaluation/evaluationParticipationDisplay";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";
import {
  ParticipationAssignmentRowCard,
  type ParticipationRowCounterparty,
} from "./ParticipationAssignmentRowCard";

export function ParticipationActionsSection({
  assignments,
  lens,
  counterparty,
  emphasizeCycle,
  emptyMessage,
  cartableView,
}: {
  assignments: EvaluationParticipationAssignment[];
  lens: "evaluatee" | "evaluator";
  counterparty: ParticipationRowCounterparty;
  emphasizeCycle?: boolean;
  emptyMessage: string;
  cartableView: ParticipationCartableView;
}) {
  const enriched = assignments as ParticipationPolicyAssignment[];
  const { actionRequired: needsAction, waiting } = splitActiveByTracking(
    enriched,
    lens,
  );

  if (needsAction.length === 0 && waiting.length === 0) {
    return (
      <p className="text-sm text-text-secondary" role="status">
        {emptyMessage}
      </p>
    );
  }

  return (
    <div className="space-y-5">
      <ParticipationActionGroup
        title="نیاز به اقدام شما"
        assignments={sortParticipationActionRequiredByUrgency(needsAction, lens)}
        highlightUrgent
        lens={lens}
        counterparty={counterparty}
        emphasizeCycle={emphasizeCycle}
        cartableView={cartableView}
      />
      <ParticipationActionGroup
        title="منتظر دیگران"
        assignments={sortParticipationWaitingByUrgency(waiting)}
        lens={lens}
        counterparty={counterparty}
        emphasizeCycle={emphasizeCycle}
        cartableView={cartableView}
        muted
      />
    </div>
  );
}

function ParticipationActionGroup({
  title,
  assignments,
  lens,
  counterparty,
  emphasizeCycle,
  cartableView,
  muted,
  highlightUrgent,
}: {
  title: string;
  assignments: ParticipationPolicyAssignment[];
  lens: "evaluatee" | "evaluator";
  counterparty: ParticipationRowCounterparty;
  emphasizeCycle?: boolean;
  cartableView: ParticipationCartableView;
  muted?: boolean;
  highlightUrgent?: boolean;
}) {
  const pageSize = getParticipationAssignmentsPageSize();
  const [visibleCount, setVisibleCount] = useState(pageSize);

  useEffect(() => {
    setVisibleCount(pageSize);
  }, [assignments, pageSize]);

  const visible = useMemo(
    () => assignments.slice(0, visibleCount),
    [assignments, visibleCount],
  );

  if (assignments.length === 0) {
    return null;
  }

  const remaining = assignments.length - visible.length;

  return (
    <section aria-labelledby={`participation-actions-${title}`}>
      <h3
        id={`participation-actions-${title}`}
        className={`mb-2 text-xs font-bold ${muted ? "text-text-secondary" : "text-text-primary"}`}
      >
        {title}
        <span className="ms-1.5 font-normal text-text-secondary">
          ({toFarsiNumber(String(assignments.length))})
        </span>
      </h3>
      <ul className="space-y-2">
        {visible.map((assignment) => {
          const state = resolveParticipationAction(assignment, lens);
          return (
            <li key={assignment.id}>
              <ParticipationAssignmentRowCard
                assignment={assignment}
                counterparty={counterparty}
                emphasizeCycle={emphasizeCycle}
                trackingHint={state.hintFa}
                actionState={state}
                cartableView={cartableView}
                compact
                highlightUrgent={highlightUrgent}
                lens={lens}
              />
            </li>
          );
        })}
      </ul>
      {remaining > 0 ? (
        <button
          type="button"
          className="mt-2 text-xs font-semibold text-primary hover:underline"
          onClick={() =>
            setVisibleCount((count) =>
              Math.min(count + pageSize, assignments.length),
            )
          }
        >
          نمایش {toFarsiNumber(String(Math.min(pageSize, remaining)))} مورد
          دیگر ({toFarsiNumber(String(remaining))} باقی‌مانده)
        </button>
      ) : null}
    </section>
  );
}