import { AlertTriangle, ChevronDown, Clock3 } from "lucide-react";
import { useCallback, useState } from "react";
import { Link } from "react-router";
import type {
  EvaluationParticipationAssignment,
} from "../../../evaluation/api";
import {
  evaluationPhaseLabel,
  formatRemainingDuration,
  participationOverviewStatusMessage,
  pickMostUrgentParticipationActionForLens,
  summarizeParticipationForLens,
} from "../../../evaluation/evaluationParticipationDisplay";
import { resolveParticipationAction } from "../../../evaluation/participationActionPolicy";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";
import {
  participationAssignmentWorkspaceHref,
  participationDisplayCtaForRow,
  participationWorkspaceLinkFromState,
} from "./participationAssignmentWorkspace";
import {
  persistParticipationOverviewExpanded,
  readPersistedParticipationOverviewExpanded,
  type ParticipationCartableView,
} from "./participationViewPersistence";

const lensTitle: Record<"evaluatee" | "evaluator", string> = {
  evaluatee: "ارزیابی‌شونده",
  evaluator: "ارزیاب",
};

type ParticipationOverviewSectionProps = {
  assignments: EvaluationParticipationAssignment[];
  lens: "evaluatee" | "evaluator";
};

export function ParticipationOverviewSection({
  assignments,
  lens,
}: ParticipationOverviewSectionProps) {
  const [expanded, setExpanded] = useState(() =>
    readPersistedParticipationOverviewExpanded(),
  );

  const toggleExpanded = useCallback(() => {
    setExpanded((open) => {
      const next = !open;
      persistParticipationOverviewExpanded(next);
      return next;
    });
  }, []);

  const lensSummary = summarizeParticipationForLens(assignments, lens);
  const statusCopy = participationOverviewStatusMessage(lensSummary);
  const urgent = pickMostUrgentParticipationActionForLens(assignments, lens);

  return (
    <section aria-label="نمای کلی کارتابل" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-text-primary">
            نمای کلی مشارکت
          </h2>
          <p className="mt-0.5 text-xs text-text-secondary">
            در نقش {lensTitle[lens]}
          </p>
        </div>
        <button
          type="button"
          className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-text-secondary hover:bg-background hover:text-text-primary"
          aria-expanded={expanded}
          onClick={toggleExpanded}
        >
          {expanded ? "جمع کردن" : "نمایش آمار"}
          <ChevronDown
            className={`size-3.5 transition-transform ${expanded ? "rotate-180" : ""}`}
            aria-hidden
          />
        </button>
      </div>

      {expanded ? (
        <div className="grid gap-2 sm:grid-cols-3">
          <MiniStat label="تخصیص فعال" value={lensSummary.active} />
          <MiniStat label="پایان‌یافته" value={lensSummary.completed} />
          <MiniStat label="بسته‌شده" value={lensSummary.closed} />
        </div>
      ) : (
        <p className="text-xs text-text-secondary">
          {toFarsiNumber(String(lensSummary.active))} فعال ·{" "}
          {toFarsiNumber(String(lensSummary.completed))} پایان‌یافته ·{" "}
          {toFarsiNumber(String(lensSummary.closed))} بسته‌شده
        </p>
      )}

      <ParticipationStatusBanner
        situation={statusCopy.situation}
        message={statusCopy.message}
        urgent={urgent}
      />
    </section>
  );
}

function MiniStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg bg-surface/80 px-3 py-2.5">
      <p className="text-xs text-text-secondary">{label}</p>
      <p className="mt-0.5 text-xl font-bold text-text-primary">
        {toFarsiNumber(String(value))}
      </p>
    </div>
  );
}

function ParticipationStatusBanner({
  situation,
  message,
  urgent,
}: {
  situation: ReturnType<typeof participationOverviewStatusMessage>["situation"];
  message: string;
  urgent: ReturnType<typeof pickMostUrgentParticipationActionForLens>;
}) {
  const toneClass =
    situation === "ACTION_REQUIRED"
      ? "border-primary/30 bg-primary/5"
      : situation === "WAITING_ONLY"
        ? "border-border bg-surface/50"
        : "border-border/60 bg-background/40";

  if (situation === "ACTION_REQUIRED" && urgent) {
    const { assignment } = urgent;
    const state = resolveParticipationAction(assignment, urgent.lens);
    const cartableView: ParticipationCartableView = urgent.lens;
    const { tab } = participationWorkspaceLinkFromState(assignment, state);
    const remaining = formatRemainingDuration(assignment.currentPhaseRemainingMs);
    const showOverdue = state.overdue || assignment.phaseOverdue;

    return (
      <div
        className={`rounded-xl border p-3 sm:p-4 ${showOverdue ? "border-danger/35 bg-danger/5" : toneClass}`}
      >
        <p className="text-sm font-medium text-text-primary">{message}</p>
        <div className="mt-3 flex flex-col gap-3 border-t border-border/50 pt-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 text-xs text-text-secondary">
            <p className="flex items-center gap-1.5 font-semibold text-text-primary">
              {showOverdue ? (
                <AlertTriangle className="size-3.5 text-danger" aria-hidden />
              ) : (
                <Clock3 className="size-3.5 text-primary" aria-hidden />
              )}
              نزدیک‌ترین اقدام
            </p>
            <p className="mt-1">
              {assignment.cycle?.name ?? "دوره"} · مرحله{" "}
              {evaluationPhaseLabel(assignment.currentPhase)}
            </p>
            {remaining ? (
              <p className={showOverdue ? "mt-0.5 text-danger" : "mt-0.5"}>
                {remaining}
              </p>
            ) : null}
          </div>
          <Link
            to={participationAssignmentWorkspaceHref(assignment.id, tab, {
              cartableView,
            })}
            className="inline-flex h-9 shrink-0 items-center justify-center rounded-xl bg-primary px-4 text-xs font-semibold text-white hover:bg-primary/90"
          >
            {participationDisplayCtaForRow(assignment, state)}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <p
      className={`rounded-xl border px-3 py-2.5 text-sm leading-6 text-text-primary ${toneClass}`}
      role="status"
    >
      {message}
    </p>
  );
}