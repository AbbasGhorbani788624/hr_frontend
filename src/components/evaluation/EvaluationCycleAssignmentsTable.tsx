import { useQuery } from "@tanstack/react-query";
import { Eye, LoaderCircle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  getEvaluationAssignment,
  listEvaluationGoals,
  type EvaluationAssignment,
  type EvaluationAssignmentSnapshot,
  type EvaluationCycle,
  type EvaluationGoal,
} from "../../evaluation/api";
import { listLockedGoalsForChat } from "../../evaluation/evaluationGoalContextChat";
import { getEvaluationErrorMessage } from "../../evaluation/evaluationErrorCopy";
import {
  assignmentStatusBadgeClass,
  evaluationAssignmentStatusLabel,
} from "../../evaluation/evaluationParticipationDisplay";
import { evaluationRelationshipLabels } from "../../evaluation/evaluationRelationshipLabels";
import { coerceChoiceOptions } from "./EvaluationSelfAssessmentQuestions";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import { Modal } from "../ui/Modal";
import { PaginationControls } from "../ui/PaginationControls";
import { TableActionButton } from "../ui/TableActionButton";
import {
  dataTableBodyCellClassName,
  dataTableClassName,
  dataTableHeadCellClassName,
  tableActionsClassName,
} from "../ui/tableStyles";

const ASSIGNMENTS_PAGE_SIZE = 25;

function phaseLabel(phase: NonNullable<EvaluationAssignment["currentPhase"]>) {
  const labels = { INITIAL: "اولیه", DURING: "حین دوره", FINAL: "نهایی" };
  return labels[phase];
}

function evaluatorDisplayName(assignment: EvaluationAssignment) {
  return (
    assignment.evaluatorEmployee?.name ??
    assignment.evaluatorExternal?.displayName ??
    "مشخص نشده"
  );
}

function ReadonlyAssignmentSnapshot({
  snapshot,
}: {
  snapshot: EvaluationAssignmentSnapshot;
}) {
  return (
    <section className="rounded-xl border border-primary/20 bg-primary-light/10 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="font-bold text-text-primary">
            {snapshot.schema.title ?? "فرم نهایی"}
          </h4>
          <p className="mt-1 text-xs text-text-secondary">
            Snapshot نسخهٔ{" "}
            {toFarsiNumber(String(snapshot.templateVersion ?? "—"))} ·
            فقط‌خواندنی
          </p>
        </div>
      </div>
      <ol className="mt-3 space-y-2">
        {(snapshot.schema.questions ?? []).map((question, index) => (
          <li
            key={question.id ?? `${snapshot.id}-${index}`}
            className="rounded-lg border border-border bg-surface p-3"
          >
            <p className="text-sm font-semibold text-text-primary">
              {toFarsiNumber(String(index + 1))}. {question.prompt}
            </p>
            <p className="mt-1 text-xs text-text-secondary">
              {question.questionType}
              {question.required ? " · پاسخ اجباری" : " · پاسخ اختیاری"}
            </p>
            {question.config.options?.length ? (
              <p className="mt-2 text-xs leading-5 text-text-secondary">
                گزینه‌ها:{" "}
                {coerceChoiceOptions(question.config.options)
                  .map((option) => option.label)
                  .join("، ")}
              </p>
            ) : null}
            {question.questionType === "RATING_SCALE" ? (
              <p className="mt-2 text-xs text-text-secondary">
                بازه: {toFarsiNumber(String(question.config.min ?? 1))} تا{" "}
                {toFarsiNumber(String(question.config.max ?? 5))}
              </p>
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  );
}

function ReadonlyApprovedGoalsPanel({ goals }: { goals: EvaluationGoal[] }) {
  const locked = listLockedGoalsForChat(goals);
  if (locked.length === 0) {
    return (
      <p className="text-sm leading-6 text-text-secondary">
        هنوز هدف توافق‌شده و قفل‌شده‌ای برای این تخصیص ثبت نشده است.
      </p>
    );
  }
  return (
    <ol className="space-y-3">
      {locked.map((goal, index) => (
        <li
          key={goal.id}
          className="rounded-xl border border-border bg-background/40 p-4"
        >
          <p className="text-sm font-bold text-text-primary">
            {toFarsiNumber(String(index + 1))}. {goal.title}
          </p>
          {goal.successCriteria?.trim() ? (
            <p className="mt-2 text-xs leading-6 text-text-secondary">
              {goal.successCriteria}
            </p>
          ) : null}
          {goal.ratingScale?.levels?.length ? (
            <ul className="mt-3 space-y-1.5 text-xs text-text-secondary">
              {goal.ratingScale.levels.map((level) => (
                <li key={level.score}>
                  <span className="font-semibold text-text-primary">
                    {toFarsiNumber(String(level.score))}:
                  </span>{" "}
                  {level.label}
                  {level.description?.trim() ? ` — ${level.description}` : ""}
                </li>
              ))}
            </ul>
          ) : null}
        </li>
      ))}
    </ol>
  );
}

type AssignmentDetailsTab = "goals" | "form";

type EvaluationCycleAssignmentsTableProps = {
  companyId: string;
  cycle: EvaluationCycle;
  assignments: EvaluationAssignment[];
};

export function EvaluationCycleAssignmentsTable({
  companyId,
  cycle,
  assignments,
}: EvaluationCycleAssignmentsTableProps) {
  const [page, setPage] = useState(1);
  const [detailsAssignmentId, setDetailsAssignmentId] = useState<string | null>(
    null,
  );
  const [detailsTab, setDetailsTab] = useState<AssignmentDetailsTab>("goals");

  const totalPages = Math.max(
    1,
    Math.ceil(assignments.length / ASSIGNMENTS_PAGE_SIZE),
  );
  const safePage = Math.min(page, totalPages);
  const pageItems = useMemo(
    () =>
      assignments.slice(
        (safePage - 1) * ASSIGNMENTS_PAGE_SIZE,
        safePage * ASSIGNMENTS_PAGE_SIZE,
      ),
    [assignments, safePage],
  );

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  useEffect(() => {
    setPage(1);
  }, [assignments.length]);

  const detailsAssignment = detailsAssignmentId
    ? assignments.find((item) => item.id === detailsAssignmentId)
    : undefined;

  const assignmentDetailQuery = useQuery({
    queryKey: ["evaluation", companyId, "assignments", detailsAssignmentId],
    enabled: Boolean(detailsAssignmentId),
    queryFn: () =>
      getEvaluationAssignment(companyId, detailsAssignmentId!),
  });

  const assignmentGoalsQuery = useQuery({
    queryKey: [
      "evaluation",
      companyId,
      "assignments",
      detailsAssignmentId,
      "admin-goals",
    ],
    enabled: Boolean(detailsAssignmentId),
    queryFn: () => listEvaluationGoals(companyId, detailsAssignmentId!),
  });

  useEffect(() => {
    if (detailsAssignmentId) {
      setDetailsTab("goals");
    }
  }, [detailsAssignmentId]);

  const hasFinalFormSnapshot = Boolean(
    assignmentDetailQuery.data?.finalFormSnapshot,
  );

  return (
    <>
      <div className="data-table-viewport mt-4 rounded-xl border border-border">
        <table className={`min-w-[44rem] ${dataTableClassName}`}>
          <thead className="bg-background text-text-secondary">
            <tr className="border-b border-border">
              <th className={dataTableHeadCellClassName}>ارزیابی‌شونده</th>
              <th className={dataTableHeadCellClassName}>روش ارزیابی</th>
              <th className={dataTableHeadCellClassName}>ارزیاب</th>
              <th className={dataTableHeadCellClassName}>وضعیت</th>
              <th className={dataTableHeadCellClassName}>فاز</th>
              <th className={dataTableHeadCellClassName}>عملیات</th>
            </tr>
          </thead>
          <tbody>
            {pageItems.map((assignment) => {
              return (
                <tr
                  key={`${assignment.id}:${assignment.relationship}:${assignment.evaluatorEmployeeId ?? ""}`}
                  className="border-b border-border/60 last:border-0"
                >
                  <td
                    className={`${dataTableBodyCellClassName} max-w-[12rem] text-start`}
                  >
                    <span className="font-semibold text-text-primary">
                      {assignment.evaluatee?.name ?? "کارمند"}
                    </span>
                  </td>
                  <td className={`${dataTableBodyCellClassName} text-xs`}>
                    {evaluationRelationshipLabels[assignment.relationship ?? ""] ??
                      assignment.relationship ??
                      "—"}
                  </td>
                  <td
                    className={`${dataTableBodyCellClassName} max-w-[11rem] text-xs text-text-primary`}
                  >
                    {evaluatorDisplayName(assignment)}
                  </td>
                  <td className={dataTableBodyCellClassName}>
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${assignmentStatusBadgeClass(assignment.status)}`}
                    >
                      {evaluationAssignmentStatusLabel(assignment.status)}
                    </span>
                  </td>
                  <td className={dataTableBodyCellClassName}>
                    {assignment.currentPhase
                      ? phaseLabel(assignment.currentPhase)
                      : "—"}
                  </td>
                  <td className={dataTableBodyCellClassName}>
                    <div className={tableActionsClassName}>
                      <TableActionButton
                        icon={Eye}
                        label="مشاهده اهداف و فرم"
                        tone="neutral"
                        onClick={() => setDetailsAssignmentId(assignment.id)}
                      />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <PaginationControls
        page={safePage}
        totalPages={totalPages}
        onPageChange={setPage}
        className="mt-4"
      />

      <Modal
        isOpen={detailsAssignmentId !== null}
        title="جزئیات تخصیص"
        description={
          detailsAssignment?.evaluatee?.name
            ? `ارزیابی‌شونده: ${detailsAssignment.evaluatee.name}`
            : undefined
        }
        onClose={() => setDetailsAssignmentId(null)}
        footer={null}
      >
        {hasFinalFormSnapshot ? (
          <div
            className="mb-4 inline-flex flex-wrap gap-1 rounded-xl border border-border bg-background/60 p-1"
            role="tablist"
            aria-label="بخش‌های جزئیات تخصیص"
          >
            <button
              type="button"
              role="tab"
              aria-selected={detailsTab === "goals"}
              onClick={() => setDetailsTab("goals")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                detailsTab === "goals"
                  ? "bg-primary text-white"
                  : "text-text-secondary hover:bg-surface hover:text-text-primary"
              }`}
            >
              اهداف توافق‌شده
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={detailsTab === "form"}
              onClick={() => setDetailsTab("form")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                detailsTab === "form"
                  ? "bg-primary text-white"
                  : "text-text-secondary hover:bg-surface hover:text-text-primary"
              }`}
            >
              فرم نهایی
            </button>
          </div>
        ) : null}

        {detailsTab === "form" && hasFinalFormSnapshot ? (
          assignmentDetailQuery.isLoading ? (
            <div
              className="flex items-center gap-2 py-3 text-xs text-text-secondary"
              role="status"
            >
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              در حال دریافت فرم...
            </div>
          ) : assignmentDetailQuery.error ? (
            <p className="text-sm text-danger" role="alert">
              {getEvaluationErrorMessage(
                assignmentDetailQuery.error,
                "دریافت جزئیات تخصیص انجام نشد.",
              )}
            </p>
          ) : assignmentDetailQuery.data?.finalFormSnapshot ? (
            <ReadonlyAssignmentSnapshot
              snapshot={assignmentDetailQuery.data.finalFormSnapshot}
            />
          ) : null
        ) : assignmentGoalsQuery.isLoading ||
          (hasFinalFormSnapshot && assignmentDetailQuery.isLoading) ? (
          <div
            className="flex items-center gap-2 py-3 text-xs text-text-secondary"
            role="status"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            در حال دریافت اهداف...
          </div>
        ) : assignmentGoalsQuery.error ? (
          <p className="text-sm text-danger" role="alert">
            {getEvaluationErrorMessage(
              assignmentGoalsQuery.error,
              "دریافت اهداف انجام نشد.",
            )}
          </p>
        ) : (
          <ReadonlyApprovedGoalsPanel goals={assignmentGoalsQuery.data ?? []} />
        )}
      </Modal>
    </>
  );
}