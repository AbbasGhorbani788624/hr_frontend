import { ChevronDown } from "lucide-react";
import { Link } from "react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { EvaluationParticipationAssignment } from "../../../evaluation/api";
import { selfAssessmentStatusLabel } from "../../../evaluation/evaluationAiChatFormat";
import {
  getEvaluationResult,
  listEvaluationGoals,
} from "../../../evaluation/api";
import {
  countParticipationArchiveAssignmentStatuses,
  formatPersianDateTime,
  getParticipationAssignmentsPageSize,
  groupParticipationAssignmentsByCycle,
  participationCycleGroupTitle,
  resolveDefaultOpenParticipationArchiveCycleId,
  sortParticipationAssignmentsNewestFirst,
} from "../../../evaluation/evaluationParticipationDisplay";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";
import { resolveParticipationAction } from "../../../evaluation/participationActionPolicy";
import type { ParticipationCartableView } from "./participationViewPersistence";
import {
  ParticipationAssignmentRowCard,
  type ParticipationRowCounterparty,
} from "./ParticipationAssignmentRowCard";
import {
  canOpenSelfAssessmentAnalysis,
  participationSelfAssessmentAnalysisHref,
} from "./participationSelfAssessmentNav";
import { participationAssignmentWorkspaceHref } from "./participationAssignmentWorkspace";

export function ParticipationArchivesByCycle({
  assignments,
  counterparty,
  emphasizeCycle,
  companyId,
  cartableView,
  showPublishedResults,
  emptyMessage,
  lens,
}: {
  assignments: EvaluationParticipationAssignment[];
  counterparty: ParticipationRowCounterparty;
  emphasizeCycle?: boolean;
  companyId: string;
  cartableView: ParticipationCartableView;
  showPublishedResults: boolean;
  emptyMessage: string;
  lens: "evaluatee" | "evaluator";
}) {
  const groups = useMemo(() => {
    return groupParticipationAssignmentsByCycle(assignments)
      .map((group) => {
        let sorted = sortParticipationAssignmentsNewestFirst(group.assignments);
        if (cartableView === "evaluator") {
          sorted = [...sorted].sort((a, b) =>
            (a.evaluatee?.name ?? "").localeCompare(
              b.evaluatee?.name ?? "",
              "fa",
            ),
          );
        }
        return { ...group, assignments: sorted };
      })
      .filter((group) => group.assignments.length > 0);
  }, [assignments, cartableView]);

  const defaultOpenCycleId = useMemo(
    () => resolveDefaultOpenParticipationArchiveCycleId(groups),
    [groups],
  );

  const [openCycles, setOpenCycles] = useState<Set<string>>(() => new Set());
  const [visibleByCycle, setVisibleByCycle] = useState<Record<string, number>>(
    {},
  );
  const pageSize = getParticipationAssignmentsPageSize();
  const defaultOpenApplied = useRef(false);

  useEffect(() => {
    if (defaultOpenApplied.current || !defaultOpenCycleId) {
      return;
    }
    defaultOpenApplied.current = true;
    setOpenCycles(new Set([defaultOpenCycleId]));
  }, [defaultOpenCycleId]);

  if (groups.length === 0) {
    return (
      <p className="text-sm text-text-secondary" role="status">
        {emptyMessage}
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {groups.map((group) => {
        const cycleOpen = openCycles.has(group.cycleId);
        const cycleTitle = participationCycleGroupTitle(group);
        const statusCounts = countParticipationArchiveAssignmentStatuses(
          group.assignments,
        );
        const visibleLimit =
          visibleByCycle[group.cycleId] ?? pageSize;
        const visibleAssignments = cycleOpen
          ? group.assignments.slice(0, visibleLimit)
          : [];
        const archiveRemaining = group.assignments.length - visibleAssignments.length;

        return (
          <section
            key={group.cycleId}
            className="rounded-xl border border-border bg-surface/40"
          >
            <button
              type="button"
              className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              aria-expanded={cycleOpen}
              onClick={() => {
                setOpenCycles((prev) => {
                  if (prev.has(group.cycleId)) {
                    return new Set();
                  }
                  return new Set([group.cycleId]);
                });
              }}
            >
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-text-primary">
                  {cycleTitle}
                </span>
                <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-text-secondary">
                  <span>
                    {toFarsiNumber(String(group.assignments.length))} مورد سابقه
                  </span>
                  {statusCounts.completed > 0 ? (
                    <span className="rounded-full bg-success/15 px-2 py-0.5 text-success">
                      {toFarsiNumber(String(statusCounts.completed))} پایان‌یافته
                    </span>
                  ) : null}
                  {statusCounts.closed > 0 ? (
                    <span className="rounded-full bg-danger/10 px-2 py-0.5 text-danger">
                      {toFarsiNumber(String(statusCounts.closed))} بسته‌شده
                    </span>
                  ) : null}
                </span>
              </span>
              <ChevronDown
                className={`size-4 shrink-0 text-text-secondary transition-transform ${cycleOpen ? "rotate-180" : ""}`}
                aria-hidden
              />
            </button>
            {cycleOpen ? (
              <div className="border-t border-border px-2 py-2">
                <ul className="space-y-2">
                  {visibleAssignments.map((assignment) => (
                    <ParticipationArchiveAssignmentItem
                      key={assignment.id}
                      assignment={assignment}
                      rowCounterparty={
                        cartableView === "evaluator" ? counterparty : undefined
                      }
                      emphasizeCycle={
                        cartableView === "evaluator" ? emphasizeCycle : false
                      }
                      companyId={companyId}
                      cartableView={cartableView}
                      showPublishedResults={showPublishedResults}
                      lens={lens}
                    />
                  ))}
                </ul>
                {archiveRemaining > 0 ? (
                  <button
                    type="button"
                    className="mt-2 text-xs font-semibold text-primary hover:underline"
                    onClick={() =>
                      setVisibleByCycle((prev) => ({
                        ...prev,
                        [group.cycleId]:
                          (prev[group.cycleId] ?? pageSize) + pageSize,
                      }))
                    }
                  >
                    نمایش {toFarsiNumber(String(Math.min(pageSize, archiveRemaining)))}{" "}
                    مورد دیگر در این دوره
                  </button>
                ) : null}
              </div>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}

function archiveEvaluateeEvaluatorLabel(
  assignment: EvaluationParticipationAssignment,
) {
  return (
    assignment.evaluatorEmployee?.name ??
    assignment.evaluatorExternal?.displayName ??
    null
  );
}

function ParticipationArchiveAssignmentItem({
  assignment,
  rowCounterparty,
  emphasizeCycle,
  companyId,
  cartableView,
  showPublishedResults,
  lens,
}: {
  assignment: EvaluationParticipationAssignment;
  rowCounterparty?: ParticipationRowCounterparty;
  emphasizeCycle?: boolean;
  companyId: string;
  cartableView: ParticipationCartableView;
  showPublishedResults: boolean;
  lens: "evaluatee" | "evaluator";
}) {
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const actionState = resolveParticipationAction(assignment, lens);
  const evaluatorLabel =
    cartableView === "evaluatee" ? archiveEvaluateeEvaluatorLabel(assignment) : null;

  return (
    <li className="rounded-lg border border-border/80 bg-background/30">
      <ParticipationAssignmentRowCard
        assignment={assignment}
        counterparty={rowCounterparty}
        emphasizeCycle={emphasizeCycle}
        actionState={actionState}
        cartableView={cartableView}
        compact
        lens={lens}
        archiveDetailExpanded={summaryOpen}
      />
      {evaluatorLabel ? (
        <p className="border-t border-border/60 px-3 py-1.5 text-xs text-text-secondary">
          ارزیاب:{" "}
          <span className="font-medium text-text-primary">{evaluatorLabel}</span>
        </p>
      ) : null}
      <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-border/60 px-3 py-2">
        <button
          type="button"
          className="text-xs font-semibold text-primary hover:underline"
          aria-expanded={summaryOpen}
          onClick={() => setSummaryOpen((open) => !open)}
        >
          {summaryOpen
            ? "بستن خلاصه سابقه"
            : "خلاصه سابقه (خودارزیابی، فرم، نتیجه)"}
        </button>
        <button
          type="button"
          className="text-xs font-semibold text-text-secondary hover:text-primary hover:underline"
          aria-expanded={detailOpen}
          onClick={() => setDetailOpen((open) => !open)}
        >
          {detailOpen ? "بستن جزئیات اهداف" : "جزئیات اهداف"}
        </button>
      </div>
      {summaryOpen ? (
        <div className="border-t border-border/60 px-3 py-2">
          <ParticipationArchiveOutcomeMeta
            assignment={assignment}
            cartableView={cartableView}
            showPublishedResults={showPublishedResults}
          />
        </div>
      ) : null}
      {detailOpen ? (
        <div className="border-t border-border/60 px-3 py-2">
          <ParticipationArchiveLazyDetails
            companyId={companyId}
            assignmentId={assignment.id}
            showPublishedResults={showPublishedResults}
            resultPublishedAt={assignment.resultPublishedAt}
          />
        </div>
      ) : null}
    </li>
  );
}

function ParticipationArchiveOutcomeMeta({
  assignment,
  cartableView,
  showPublishedResults,
}: {
  assignment: EvaluationParticipationAssignment;
  cartableView: ParticipationCartableView;
  showPublishedResults: boolean;
}) {
  const selfLabel = selfAssessmentStatusLabel(
    assignment.selfAssessmentDisplayStatus,
  );
  const finalLabel =
    assignment.finalFormStatus === "SUBMITTED"
      ? "ارزیابی نهایی ارسال‌شده"
      : assignment.finalFormStatus === "DRAFT"
        ? "پیش‌نویس ارزیابی نهایی"
        : "ارزیابی نهایی ثبت نشده";

  const published = Boolean(assignment.resultPublishedAt);
  const resultLabel = published
    ? `منتشرشده · ${formatPersianDateTime(assignment.resultPublishedAt)}`
    : showPublishedResults
      ? "هنوز منتشر نشده"
      : "—";

  return (
    <dl className="grid gap-1.5 text-xs text-text-secondary sm:grid-cols-2">
      <div>
        <dt className="font-semibold text-text-primary">خودارزیابی</dt>
        <dd>{selfLabel}</dd>
      </div>
      <div>
        <dt className="font-semibold text-text-primary">فرم ارزیابی نهایی</dt>
        <dd>{finalLabel}</dd>
      </div>
      {showPublishedResults ? (
        <div className="sm:col-span-2">
          <dt className="font-semibold text-text-primary">انتشار نتیجه</dt>
          <dd>{resultLabel}</dd>
        </div>
      ) : null}
      {showPublishedResults && cartableView === "evaluatee" ? (
        <div className="mt-1 flex flex-wrap gap-2 sm:col-span-2">
          {canOpenSelfAssessmentAnalysis(assignment.selfAssessmentDisplayStatus) ? (
            <Link
              to={participationSelfAssessmentAnalysisHref(
                assignment.id,
                cartableView,
              )}
              className="inline-flex h-8 items-center rounded-lg border border-border bg-background px-3 text-xs font-semibold text-primary hover:border-primary/40"
            >
              تحلیل خودارزیابی
            </Link>
          ) : null}
          {published ? (
            <Link
              to={participationAssignmentWorkspaceHref(assignment.id, "END", {
                cartableView,
              })}
              className="inline-flex h-8 items-center rounded-lg bg-primary px-3 text-xs font-semibold text-white hover:bg-primary/90"
            >
              گزارش نهایی ارزیابی
            </Link>
          ) : null}
        </div>
      ) : null}
    </dl>
  );
}

function ParticipationArchiveLazyDetails({
  companyId,
  assignmentId,
  showPublishedResults,
  resultPublishedAt,
}: {
  companyId: string;
  assignmentId: string;
  showPublishedResults: boolean;
  resultPublishedAt: string | null | undefined;
}) {
  const goalsQuery = useQuery({
    queryKey: ["evaluation", companyId, assignmentId, "archive-goals"],
    queryFn: () => listEvaluationGoals(companyId, assignmentId),
  });

  const resultQuery = useQuery({
    queryKey: ["evaluation", companyId, assignmentId, "archive-result"],
    enabled: showPublishedResults && Boolean(resultPublishedAt),
    queryFn: () => getEvaluationResult(companyId, assignmentId),
  });

  if (goalsQuery.isLoading) {
    return (
      <p className="mt-2 text-xs text-text-secondary" role="status">
        در حال بارگذاری اهداف…
      </p>
    );
  }

  if (goalsQuery.error) {
    return (
      <p className="mt-2 text-xs text-danger" role="alert">
        بارگذاری اهداف انجام نشد.
      </p>
    );
  }

  const goals = goalsQuery.data ?? [];
  const result = resultQuery.data;
  const published =
    showPublishedResults && result?.publishedAt && result.publishedSnapshot;

  return (
    <div className="mt-2 space-y-2 text-xs text-text-secondary">
      <div>
        <p className="font-semibold text-text-primary">اهداف ({goals.length})</p>
        {goals.length === 0 ? (
          <p>هدفی ثبت نشده است.</p>
        ) : (
          <ul className="mt-1 list-inside list-disc space-y-0.5">
            {goals.slice(0, 8).map((goal) => (
              <li key={goal.id}>{goal.title}</li>
            ))}
            {goals.length > 8 ? (
              <li>… و {toFarsiNumber(String(goals.length - 8))} مورد دیگر</li>
            ) : null}
          </ul>
        )}
      </div>
      {showPublishedResults && resultPublishedAt ? (
        <div>
          <p className="font-semibold text-text-primary">نتیجه منتشرشده</p>
          {resultQuery.isLoading ? (
            <p role="status">در حال بررسی نتیجه…</p>
          ) : published ? (
            <p>
              منتشرشده در{" "}
              {formatPersianDateTime(result?.publishedAt ?? null)}
            </p>
          ) : (
            <p>نتیجه‌ای برای نمایش منتشر نشده است.</p>
          )}
        </div>
      ) : null}
    </div>
  );
}