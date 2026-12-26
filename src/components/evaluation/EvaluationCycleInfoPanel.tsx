import type { ReactNode } from "react";
import type { EvaluationCycle } from "../../evaluation/api";
import { cyclePurposeText } from "../../evaluation/evaluationCycleDisplay";
import type { EvaluationCycleOperationalDisplay } from "../../evaluation/evaluationCycleOperationalDisplay";
import { EvaluationCycleOperationalStatus } from "./EvaluationCycleOperationalStatus";
import {
  evaluationCycleStatusBadgeClass,
  evaluationCycleStatusLabel,
} from "../../evaluation/evaluationParticipationDisplay";
import {
  evaluationCycleStatusLabels,
  evaluationRelationshipLabels,
} from "../../evaluation/evaluationRelationshipLabels";
import { toFarsiNumber } from "../../utils/TofarsiNumber";

type Props = {
  cycle: EvaluationCycle;
  formatDate: (value: string | null | undefined) => string;
  showPhaseDeadlines?: boolean;
  operationalDisplay?: EvaluationCycleOperationalDisplay | null;
};

export function EvaluationCycleStatusBadge({
  status,
}: {
  status: EvaluationCycle["status"];
}) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${evaluationCycleStatusBadgeClass(status)}`}
    >
      {evaluationCycleStatusLabels[status] ?? evaluationCycleStatusLabel(status)}
    </span>
  );
}

export function EvaluationCycleEnabledMethods({
  relationships,
}: {
  relationships: EvaluationCycle["enabledRelationships"];
}) {
  if (!relationships?.length) {
    return <span className="text-xs text-text-secondary">—</span>;
  }
  return (
    <ul className="flex flex-wrap gap-1.5">
      {relationships.map((rel) => (
        <li
          key={rel}
          className="rounded-full border border-border bg-background/60 px-2 py-0.5 text-[11px] font-medium text-text-primary"
        >
          {evaluationRelationshipLabels[rel] ?? rel}
        </li>
      ))}
    </ul>
  );
}

export function EvaluationCyclePurposeLine({
  cycle,
  className = "",
}: {
  cycle: Pick<EvaluationCycle, "purpose">;
  className?: string;
}) {
  const purpose = cyclePurposeText(cycle);
  return (
    <span className={`line-clamp-2 text-xs text-text-secondary ${className}`}>
      {purpose}
    </span>
  );
}

export function EvaluationCycleInfoPanel({
  cycle,
  formatDate,
  showPhaseDeadlines = false,
  operationalDisplay = null,
}: Props) {
  const purpose = cyclePurposeText(cycle);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-text-primary">{cycle.name}</h2>
            <EvaluationCycleStatusBadge status={cycle.status} />
          </div>
          {operationalDisplay ? (
            <EvaluationCycleOperationalStatus display={operationalDisplay} />
          ) : null}
          <p className="text-sm text-text-secondary">
            دوره مدیریت عملکرد {toFarsiNumber(String(cycle.cycleNumber))} · شروع{" "}
            {formatDate(cycle.startDate)} · پایان {formatDate(cycle.endDate)}
          </p>
        </div>
      </div>

      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <InfoBlock label="هدف" className="sm:col-span-2">
          <p className="whitespace-pre-wrap leading-6 text-text-primary">{purpose}</p>
        </InfoBlock>
        <InfoBlock label="روش‌های ارزیابی" className="sm:col-span-2">
          <EvaluationCycleEnabledMethods relationships={cycle.enabledRelationships} />
        </InfoBlock>
        {cycle.description ? (
          <InfoBlock label="توضیحات تکمیلی" className="sm:col-span-2">
            <p className="leading-6 text-text-primary">{cycle.description}</p>
          </InfoBlock>
        ) : null}
      </dl>

      {showPhaseDeadlines ? (
        <dl className="grid gap-3 text-sm sm:grid-cols-3">
          <InfoBlock label="مهلت آغاز دوره">
            {formatDate(cycle.initialEndsAt)}
          </InfoBlock>
          <InfoBlock label="مهلت حین دوره">
            {formatDate(cycle.duringEndsAt)}
          </InfoBlock>
          <InfoBlock label="مهلت پایان دوره">
            {formatDate(cycle.finalEndsAt)}
          </InfoBlock>
        </dl>
      ) : null}
    </div>
  );
}

function InfoBlock({
  label,
  children,
  className = "",
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-xl border border-border/70 bg-background/40 p-3 ${className}`}
    >
      <dt className="text-xs font-semibold text-text-secondary">{label}</dt>
      <dd className="mt-1 font-normal text-text-primary">{children}</dd>
    </div>
  );
}