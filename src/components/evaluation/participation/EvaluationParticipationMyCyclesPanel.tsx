import { Layers3 } from "lucide-react";
import type { EvaluationParticipationCycleGroup } from "../../../evaluation/evaluationParticipationDisplay";
import { EvaluationParticipationCycleHistoryCard } from "./EvaluationParticipationCycleHistoryCard";

export function EvaluationParticipationMyCyclesPanel({
  groups,
  highlightCycleId,
}: {
  groups: EvaluationParticipationCycleGroup[];
  highlightCycleId?: string;
}) {
  if (groups.length === 0) {
    return null;
  }

  return (
    <article
      id="participation-my-cycles"
      className="flex max-h-[min(40vh,28rem)] flex-col rounded-2xl border border-border bg-surface p-5 shadow-sm scroll-mt-6 sm:max-h-[50vh]"
    >
      <div className="flex shrink-0 items-center gap-2">
        <Layers3 className="size-5 text-primary" aria-hidden="true" />
        <h2 className="font-bold text-text-primary">دوره‌های من</h2>
        <span className="text-xs text-text-secondary">
          ({groups.length} دوره)
        </span>
      </div>
      <div
        className="mt-4 min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain pe-1 [-webkit-overflow-scrolling:touch]"
        role="region"
        aria-label="فهرست دوره‌های مشارکت"
      >
        <ul className="space-y-2">
          {groups.map((group) => (
            <li key={group.cycleId}>
              <EvaluationParticipationCycleHistoryCard
                group={group}
                highlighted={highlightCycleId === group.cycleId}
              />
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}