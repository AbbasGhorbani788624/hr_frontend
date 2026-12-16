import { AlertCircle, CalendarClock, ClipboardList, UserRound } from "lucide-react";
import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { hasEmployeeProfile } from "../auth/authEmployee";
import { useAuth } from "../auth/auth-context";
import {
  getEvaluationParticipationAssignments,
  type EvaluationParticipationAssignment,
} from "../evaluation/api";
import { getEvaluationErrorMessage } from "../evaluation/evaluationErrorCopy";
import { Select } from "../components/ui/Select";

export function EvaluationParticipationPage() {
  const { user } = useAuth();
  const hasEmployee = hasEmployeeProfile(user);
  const companyId = user?.employee?.companyId ?? "";
  const employeeName = [user?.person?.firstName, user?.person?.lastName]
    .filter(Boolean)
    .join(" ");
  const [phaseFilter, setPhaseFilter] = useState<
    "ALL" | "INITIAL" | "DURING" | "FINAL"
  >("ALL");
  const [roleFilter, setRoleFilter] = useState<
    "ALL" | "EVALUATEE" | "EVALUATOR"
  >("ALL");
  const [overdueOnly, setOverdueOnly] = useState(false);
  const assignmentsQuery = useQuery({
    queryKey: ["evaluation", companyId, "participation"],
    enabled: hasEmployee && Boolean(companyId),
    queryFn: () => getEvaluationParticipationAssignments(companyId),
  });
  const filteredAssignments = useMemo(() => {
    return (assignmentsQuery.data ?? []).filter((assignment) => {
      if (phaseFilter !== "ALL" && assignment.currentPhase !== phaseFilter) {
        return false;
      }
      if (
        roleFilter !== "ALL" &&
        assignment.participationRole !== roleFilter
      ) {
        return false;
      }
      if (overdueOnly && !assignment.phaseOverdue) {
        return false;
      }
      return true;
    });
  }, [assignmentsQuery.data, overdueOnly, phaseFilter, roleFilter]);

  if (!hasEmployee) {
    return (
      <main
        className="mx-auto max-w-3xl space-y-5 pb-8"
        dir="rtl"
        role="alert"
      >
        <header className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
          <p className="text-sm font-semibold text-primary">ارزیابی ۳۶۰°</p>
          <h1 className="mt-1 text-xl font-bold text-text-primary">
            کارتابل مشارکت
          </h1>
        </header>
        <section className="rounded-2xl border border-warning/30 bg-surface p-6">
          <h2 className="font-bold text-text-primary">پروندهٔ کارمندی یافت نشد</h2>
          <p className="mt-2 text-sm leading-6 text-text-secondary">
            کارتابل ارزیابی برای حساب‌هایی در دسترس است که به‌عنوان کارمند در یک شرکت ثبت شده‌اند.
            اگر این مورد اشتباه است، با مدیر شرکت تماس بگیرید.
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
    <main className="mx-auto max-w-5xl space-y-5 pb-8" dir="rtl">
      <header className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <p className="text-sm font-semibold text-primary">ارزیابی ۳۶۰°</p>
        <h1 className="mt-1 text-xl font-bold text-text-primary">
          کارتابل مشارکت
        </h1>
        <p className="mt-2 text-sm leading-6 text-text-secondary">
          {employeeName ? `${employeeName} عزیز، ` : ""}
          به کارتابل ارزیابی خوش آمدید.
        </p>
        <Link
          to="/evaluation/participation#evaluation-inbox"
          className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90"
        >
          <ClipboardList className="size-4" aria-hidden="true" />
          مشاهدهٔ کارتابل ارزیابی
        </Link>
      </header>

      <section
        id="evaluation-inbox"
        className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6"
      >
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-full bg-primary-light/50 text-primary">
            <UserRound className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-bold text-text-primary">وظایف ارزیابی شما</h2>
            <p className="mt-1 text-xs text-text-secondary">
              تخصیص‌هایی که در آن‌ها ارزیاب یا ارزیابی‌شونده هستید.
            </p>
          </div>
        </div>

        {assignmentsQuery.isLoading ? (
          <p className="mt-6 text-center text-sm text-text-secondary" role="status">
            در حال دریافت وظایف ارزیابی...
          </p>
        ) : assignmentsQuery.error ? (
          <p
            className="mt-6 flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm leading-6 text-danger"
            role="alert"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {getEvaluationErrorMessage(
              assignmentsQuery.error,
              "دریافت وظایف ارزیابی انجام نشد.",
            )}
          </p>
        ) : assignmentsQuery.data?.length ? (
          <>
            <div className="mt-5 grid gap-3 rounded-xl bg-background p-3 sm:grid-cols-3">
              <label className="text-xs font-semibold text-text-secondary">
                فاز
                <Select
                  value={phaseFilter}
                  onChange={(event) =>
                    setPhaseFilter(
                      event.currentTarget.value as
                        | "ALL"
                        | "INITIAL"
                        | "DURING"
                        | "FINAL",
                    )
                  }
                  className="mt-1 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm"
                >
                  <option value="ALL">همه فازها</option>
                  <option value="INITIAL">اولیه</option>
                  <option value="DURING">حین دوره</option>
                  <option value="FINAL">نهایی</option>
                </Select>
              </label>
              <label className="text-xs font-semibold text-text-secondary">
                نقش
                <Select
                  value={roleFilter}
                  onChange={(event) =>
                    setRoleFilter(
                      event.currentTarget.value as
                        | "ALL"
                        | "EVALUATEE"
                        | "EVALUATOR",
                    )
                  }
                  className="mt-1 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm"
                >
                  <option value="ALL">همه نقش‌ها</option>
                  <option value="EVALUATEE">ارزیابی‌شونده</option>
                  <option value="EVALUATOR">ارزیاب</option>
                </Select>
              </label>
              <label className="flex items-end gap-2 pb-2 text-xs font-semibold text-text-secondary">
                <input
                  type="checkbox"
                  checked={overdueOnly}
                  onChange={(event) => setOverdueOnly(event.currentTarget.checked)}
                  className="size-4 accent-primary"
                />
                فقط موعد گذشته
              </label>
            </div>
            {filteredAssignments.length ? (
              <ul className="mt-5 grid gap-3">
                {filteredAssignments.map((assignment) => (
                  <li key={assignment.id}>
                    <ParticipationAssignmentCard assignment={assignment} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-5 rounded-xl border border-dashed border-border p-6 text-center text-sm text-text-secondary">
                با این فیلترها تخصیصی یافت نشد.
              </p>
            )}
          </>
        ) : (
          <div className="mt-6 rounded-xl border border-dashed border-border p-8 text-center">
            <h3 className="font-semibold text-text-primary">
              هنوز وظیفهٔ ارزیابی‌ای برای شما ثبت نشده است
            </h3>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-text-secondary">
              وقتی در یک دوره به‌عنوان ارزیاب یا ارزیابی‌شونده تعیین شوید، وظایف و مهلت‌های شما در این بخش نمایش داده می‌شود.
            </p>
          </div>
        )}
      </section>
    </main>
  );
}

function ParticipationAssignmentCard({
  assignment,
}: {
  assignment: EvaluationParticipationAssignment;
}) {
  const role =
    assignment.participationRole === "EVALUATOR"
      ? "ارزیاب"
      : assignment.participationRole === "EVALUATEE"
        ? "ارزیابی‌شونده"
        : "مشارکت‌کننده";
  const phase =
    assignment.currentPhase === "INITIAL"
      ? "اولیه"
      : assignment.currentPhase === "DURING"
        ? "حین دوره"
        : assignment.currentPhase === "FINAL"
          ? "نهایی"
          : "در انتظار شروع";
  const otherParty =
    assignment.participationRole === "EVALUATOR"
      ? assignment.evaluatee?.name
      : assignment.evaluatorEmployee?.name ??
        assignment.evaluatorExternal?.displayName;
  const relationshipLabels: Record<string, string> = {
    TOP_DOWN: "از بالا به پایین",
    BOTTOM_UP: "از پایین به بالا",
    PEER: "همکار هم‌سطح",
    INTERNAL_CUSTOMER: "مشتری داخلی",
    EXTERNAL_CUSTOMER: "مشتری خارجی",
  };
  const cta =
    assignment.currentPhase === "INITIAL"
      ? assignment.participationRole === "EVALUATEE"
        ? "اهداف و خودارزیابی"
        : "اهداف و توافق"
      : assignment.currentPhase === "DURING"
        ? "یادداشت‌ها و شواهد"
        : assignment.currentPhase === "FINAL"
          ? assignment.participationRole === "EVALUATEE" &&
            assignment.relationship === "TOP_DOWN"
            ? "فرم نهایی"
            : assignment.participationRole === "EVALUATOR"
              ? "فرم نهایی"
              : "مشاهدهٔ تخصیص"
          : assignment.status === "COMPLETED" &&
              assignment.participationRole === "EVALUATEE"
            ? "مشاهده نتیجه"
            : "مشاهدهٔ تخصیص";

  return (
    <article className="flex flex-col gap-4 rounded-xl border border-border p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-semibold text-text-primary">
            {assignment.cycle?.name ?? "دورهٔ ارزیابی"}
          </h3>
          {assignment.relationship ? (
            <span className="rounded-full bg-primary-light/30 px-2 py-1 text-xs text-primary">
              {relationshipLabels[assignment.relationship] ?? assignment.relationship}
            </span>
          ) : null}
        </div>
        <p className="mt-1 text-sm text-text-secondary">
          نقش شما: {role}
          {otherParty ? ` · طرف دیگر: ${otherParty}` : ""}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-text-secondary">
          <span>فاز: {phase}</span>
          {assignment.cycle?.finalEndsAt ? (
            <span className="inline-flex items-center gap-1">
              <CalendarClock className="size-3.5" aria-hidden="true" />
              پایان دوره:{" "}
              {new Intl.DateTimeFormat("fa-IR", {
                dateStyle: "medium",
              }).format(new Date(assignment.cycle.finalEndsAt))}
            </span>
          ) : null}
          {assignment.phaseOverdue ? (
            <span className="font-semibold text-danger">مهلت فاز گذشته است</span>
          ) : null}
        </div>
      </div>
      <Link
        to={`/evaluation/assignments/${encodeURIComponent(assignment.id)}`}
        className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-primary/30 px-4 text-sm font-semibold text-primary hover:bg-primary/5"
      >
        {cta}
        <span aria-hidden="true">←</span>
      </Link>
    </article>
  );
}
