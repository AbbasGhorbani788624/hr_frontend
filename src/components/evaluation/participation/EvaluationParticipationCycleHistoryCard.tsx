import { ChevronLeft } from "lucide-react";
import { Link } from "react-router";
import type { EvaluationParticipationCycleGroup } from "../../../evaluation/evaluationParticipationDisplay";
import {
  evaluationCycleStatusBadgeClass,
  evaluationCycleStatusLabel,
  formatCycleParticipationSummaryLines,
  formatPersianDate,
} from "../../../evaluation/evaluationParticipationDisplay";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";

export function EvaluationParticipationCycleHistoryCard({
  group,
  highlighted,
}: {
  group: EvaluationParticipationCycleGroup;
  highlighted?: boolean;
}) {
  const cycle = group.cycle;
  const title = cycle?.name ?? "دوره مدیریت عملکرد";
  const summaryLines = formatCycleParticipationSummaryLines(group.statusCounts);

  const roleLines: string[] = [];
  if (group.evaluatorCount > 0) {
    roleLines.push(
      `${toFarsiNumber(String(group.evaluatorCount))} ارزیاب`,
    );
  }
  if (group.evaluateeCount > 0) {
    roleLines.push(
      `${toFarsiNumber(String(group.evaluateeCount))} ارزیابی‌شونده`,
    );
  }

  return (
    <Link
      to={`/evaluation/participation/cycles/${encodeURIComponent(group.cycleId)}`}
      className={`block rounded-xl border bg-background/40 p-4 transition hover:border-primary/40 hover:bg-background/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
        highlighted ? "border-primary ring-2 ring-primary/15" : "border-border"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-text-primary">{title}</h3>
            {cycle?.cycleNumber != null ? (
              <span className="text-xs text-text-secondary">
                (دوره {toFarsiNumber(String(cycle.cycleNumber))})
              </span>
            ) : null}
            {cycle?.status ? (
              <span
                className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${evaluationCycleStatusBadgeClass(cycle.status)}`}
              >
                {evaluationCycleStatusLabel(cycle.status)}
              </span>
            ) : null}
          </div>
          <p className="mt-2 text-xs text-text-secondary">
            {formatPersianDate(cycle?.startDate)} — {formatPersianDate(cycle?.endDate)}
          </p>
          <ul className="mt-2 space-y-0.5 text-xs text-text-secondary">
            {roleLines.map((line) => (
              <li key={line}>{line}</li>
            ))}
            {summaryLines.map((line) => (
              <li key={line} className="text-text-primary">
                {line}
              </li>
            ))}
            {summaryLines.length === 0 && roleLines.length === 0 ? (
              <li>بدون تخصیص ثبت‌شده</li>
            ) : null}
          </ul>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-primary">
          جزئیات دوره
          <ChevronLeft className="size-4" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}