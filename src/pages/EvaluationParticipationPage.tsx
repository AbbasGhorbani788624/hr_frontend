import { AlertCircle } from "lucide-react";
import { Link } from "react-router";
import { useMemo } from "react";
import { hasEmployeeProfile } from "../auth/authEmployee";
import { useAuth } from "../auth/auth-context";
import { EvaluationParticipationCyclesTable } from "../components/evaluation/participation/EvaluationParticipationCyclesTable";
import { PageHeader } from "../components/layout/PageHeader";
import { getEvaluationErrorMessage } from "../evaluation/evaluationErrorCopy";
import { groupParticipationAssignmentsByCycle } from "../evaluation/evaluationParticipationDisplay";
import { useEvaluationParticipationWorkbench } from "../evaluation/hooks/useEvaluationParticipationWorkbench";

export function EvaluationParticipationPage() {
  const { user } = useAuth();
  const hasEmployee = hasEmployeeProfile(user);
  const employeeName = [user?.person?.firstName, user?.person?.lastName]
    .filter(Boolean)
    .join(" ");

  const { workbenchQuery } = useEvaluationParticipationWorkbench();

  const participationCycleGroups = useMemo(
    () =>
      groupParticipationAssignmentsByCycle(
        workbenchQuery.data?.assignments ?? [],
      ),
    [workbenchQuery.data?.assignments],
  );

  if (!hasEmployee) {
    return (
      <main className="mx-auto max-w-3xl space-y-5 pb-8" dir="rtl" role="alert">
        <header className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
          <p className="text-sm font-semibold text-primary">مدیریت عملکرد</p>
          <h1 className="mt-1 text-xl font-bold text-text-primary">
            کارتابل مشارکت
          </h1>
        </header>
        <section className="rounded-2xl border border-warning/30 bg-surface p-6">
          <h2 className="font-bold text-text-primary">
            پروندهٔ کارمندی یافت نشد
          </h2>
          <p className="mt-2 text-sm leading-6 text-text-secondary">
            کارتابل ارزیابی برای حساب‌هایی در دسترس است که به‌عنوان کارمند در یک
            شرکت ثبت شده‌اند.
          </p>
          <Link
            to="/"
            className="mt-4 inline-flex text-sm font-semibold text-primary hover:underline"
          >
            بازگشت به داشبورد
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl space-y-5 pb-10" dir="rtl">
      <PageHeader
        eyebrow="مدیریت عملکرد"
        title="کارتابل مشارکت"
        description={
          employeeName
            ? `${employeeName} عزیز، دوره‌های مدیریت عملکرد خود را در جدول زیر ببینید و برای جزئیات هر دوره روی یک ردیف کلیک کنید.`
            : "دوره‌های مدیریت عملکرد خود را در جدول زیر ببینید و برای جزئیات هر دوره روی یک ردیف کلیک کنید."
        }
      />

      {workbenchQuery.isLoading ? (
        <p className="text-center text-sm text-text-secondary" role="status">
          در حال دریافت وضعیت ارزیابی...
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
      ) : participationCycleGroups.length > 0 ? (
        <EvaluationParticipationCyclesTable groups={participationCycleGroups} />
      ) : (
        <section className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center">
          <h2 className="font-semibold text-text-primary">
            هنوز تخصیص ارزیابی برای شما ثبت نشده است
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-text-secondary">
            پس از تعیین شما در یک دوره مدیریت عملکرد، آن دوره در این جدول نمایش داده می‌شود.
          </p>
        </section>
      )}
    </main>
  );
}