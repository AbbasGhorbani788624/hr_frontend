import type { ReactNode } from "react";
import type { EvaluationParticipationAssignment } from "../../../evaluation/api";
import {
  ParticipationAssignmentRowCard,
  type ParticipationRowCounterparty,
} from "./ParticipationAssignmentRowCard";

export function EvaluationRoleAssignmentSection({
  icon,
  title,
  description,
  assignments,
  counterparty,
  emptyTitle,
  emptyDescription,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  assignments: EvaluationParticipationAssignment[];
  counterparty: ParticipationRowCounterparty;
  emptyTitle: string;
  emptyDescription: string;
}) {
  return (
    <section className="space-y-4" aria-labelledby={`cycle-role-${counterparty}`}>
      <header className="flex items-center gap-3">
        <span className="text-primary" aria-hidden="true">
          {icon}
        </span>
        <div>
          <h2
            id={`cycle-role-${counterparty}`}
            className="text-lg font-bold text-text-primary"
          >
            {title}
          </h2>
          <p className="text-xs text-text-secondary">{description}</p>
        </div>
      </header>

      {assignments.length > 0 ? (
        <ul className="space-y-3">
          {assignments.map((assignment) => (
            <li key={assignment.id}>
              <ParticipationAssignmentRowCard
                assignment={assignment}
                counterparty={counterparty}
                lens={
                  assignment.participationRole === "EVALUATOR"
                    ? "evaluator"
                    : "evaluatee"
                }
              />
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center">
          <h3 className="font-semibold text-text-primary">{emptyTitle}</h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-text-secondary">
            {emptyDescription}
          </p>
        </div>
      )}
    </section>
  );
}
