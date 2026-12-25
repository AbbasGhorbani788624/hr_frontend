import { AlertCircle, ArrowRight } from "lucide-react";
import { Link, useParams } from "react-router";
import { useMemo } from "react";
import { EvaluationParticipationCycleRoleAccordion } from "../components/evaluation/participation/EvaluationParticipationCycleRoleAccordion";
import { PageHeader } from "../components/layout/PageHeader";
import { EvaluationCycleInfoPanel } from "../components/evaluation/EvaluationCycleInfoPanel";
import { getEvaluationErrorMessage } from "../evaluation/evaluationErrorCopy";
import {
  findParticipationCycleGroup,
  formatCycleParticipationSummaryLines,
  formatPersianDate,
  groupParticipationAssignmentsByCycle,
} from "../evaluation/evaluationParticipationDisplay";
import { useEvaluationParticipationWorkbench } from "../evaluation/hooks/useEvaluationParticipationWorkbench";
export function EvaluationParticipationCyclePage() {
  const { cycleId: cycleIdParam } = useParams<{ cycleId: string }>();
  const cycleId = cycleIdParam?.trim() ?? "";
  const { hasEmployee, workbenchQuery } = useEvaluationParticipationWorkbench();

  const cycleGroup = useMemo(() => {
    const groups = groupParticipationAssignmentsByCycle(
      workbenchQuery.data?.assignments ?? [],
    );
    if (!cycleId) {
      return undefined;
    }
    return findParticipationCycleGroup(groups, cycleId);
  }, [workbenchQuery.data?.assignments, cycleId]);

  if (!hasEmployee) {
    return (
      <main className="mx-auto max-w-3xl space-y-5 pb-8" dir="rtl" role="alert">
        <p className="text-sm text-text-secondary">
          پروندهٔ کارمندی برای این حساب یافت نشد.
        </p>
        <Link
          to="/evaluation/participation"
          className="text-sm font-semibold text-primary hover:underline"
        >
          بازگشت به کارتابل
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl space-y-5 pb-10" dir="rtl">
      <Link
        to="/evaluation/participation"
        className="inline-flex items-center gap-1 rounded-xl border border-border bg-surface px-3 py-2 text-sm font-semibold text-primary hover:border-primary/40"
      >
        <ArrowRight className="size-4" aria-hidden="true" />
        بازگشت به فهرست دوره‌های مدیریت عملکرد
      </Link>

      <PageHeader
        eyebrow="مدیریت عملکرد"
        title="جزئیات دوره مدیریت عملکرد"
        description="نقش خود را انتخاب کنید و هر تخصیص را باز کنید تا وضعیت مراحل و ورود به workspace را ببینید."
      />

      {workbenchQuery.isLoading ? (
        <p className="text-center text-sm text-text-secondary" role="status">
          در حال دریافت اطلاعات دوره...
        </p>
      ) : workbenchQuery.error ? (
        <p
          className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger"
          role="alert"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {getEvaluationErrorMessage(
            workbenchQuery.error,
            "دریافت کارتابل ارزیابی انجام نشد.",
          )}
        </p>
      ) : !cycleId ? (
        <section
          className="rounded-2xl border border-danger/30 bg-danger/5 p-6"
          role="alert"
        >
          <h2 className="font-semibold text-text-primary">شناسهٔ دوره نامعتبر است</h2>
        </section>
      ) : !cycleGroup ? (
        <section
          className="rounded-2xl border border-warning/30 bg-surface p-6"
          role="alert"
        >
          <h2 className="font-semibold text-text-primary">دوره یافت نشد</h2>
          <p className="mt-2 text-sm text-text-secondary">
            در این دوره تخصیصی برای شما ثبت نشده یا دسترسی مجاز ندارید.
          </p>
        </section>
      ) : (
        <>
          <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
            {cycleGroup.cycle ? (
              <EvaluationCycleInfoPanel
                cycle={cycleGroup.cycle}
                formatDate={formatPersianDate}
              />
            ) : (
              <h1 className="text-xl font-bold text-text-primary">دوره مدیریت عملکرد</h1>
            )}
            <p className="mt-3 text-sm text-text-secondary">
              {formatCycleParticipationSummaryLines(cycleGroup.statusCounts).join(
                " · ",
              ) || "—"}
            </p>
          </section>

          <EvaluationParticipationCycleRoleAccordion
            evaluatorAssignments={cycleGroup.evaluatorAssignments}
            evaluateeAssignments={cycleGroup.evaluateeAssignments}
          />
        </>
      )}
    </main>
  );
}
