import {
  AlertCircle,
  CalendarClock,
  Clock3,
  Layers3,
  UserRound,
} from "lucide-react";
import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState, type ReactNode } from "react";
import { hasEmployeeProfile } from "../auth/authEmployee";
import { useAuth } from "../auth/auth-context";
import {
  defaultTabForPhase,
  type AssignmentWorkspaceTab,
} from "../components/evaluation/evaluationAssignmentWorkspace";
import { EvaluationPhaseTimeline } from "../components/evaluation/EvaluationPhaseTimeline";
import { PageHeader } from "../components/layout/PageHeader";
import {
  getEvaluationParticipationWorkbench,
  type EvaluationParticipationAssignment,
  type EvaluationParticipationBucket,
  type EvaluationCycle,
} from "../evaluation/api";
import { getEvaluationErrorMessage } from "../evaluation/evaluationErrorCopy";
import {
  assignmentStatusBadgeClass,
  cyclePhaseScheduleLines,
  currentPhaseWindow,
  evaluationAssignmentStatusLabel,
  evaluationCycleStatusLabel,
  evaluationPhaseLabel,
  formatPersianDate,
  formatPersianDateTime,
  formatRemainingDuration,
  timelineFromAssignment,
  formatAssignmentCloseReasonDetail,
} from "../evaluation/evaluationParticipationDisplay";
import { toFarsiNumber } from "../utils/TofarsiNumber";

type WorkbenchTab = EvaluationParticipationBucket | "ALL_EVALUATEE" | "MY_CYCLES";

const evaluatorTabs: { id: WorkbenchTab; label: string }[] = [
  { id: "PENDING_ACTION", label: "در انتظار اقدام" },
  { id: "ACTIVE", label: "فعال" },
  { id: "NEAR_DEADLINE", label: "نزدیک مهلت" },
  { id: "COMPLETED", label: "تکمیل‌شده" },
  { id: "CLOSED", label: "بسته‌شده" },
  { id: "FUTURE", label: "دوره‌های آینده" },
];

const relationshipLabels: Record<string, string> = {
  TOP_DOWN: "از بالا به پایین",
  BOTTOM_UP: "از پایین به بالا",
  PEER: "همکار",
  INTERNAL_CUSTOMER: "مشتری داخلی",
  EXTERNAL_CUSTOMER: "مشتری خارجی",
};

export function EvaluationParticipationPage() {
  const { user } = useAuth();
  const hasEmployee = hasEmployeeProfile(user);
  const companyId = user?.employee?.companyId ?? "";
  const employeeName = [user?.person?.firstName, user?.person?.lastName]
    .filter(Boolean)
    .join(" ");
  const [evaluatorTab, setEvaluatorTab] = useState<WorkbenchTab>("ACTIVE");
  const [roleView, setRoleView] = useState<"ALL" | "EVALUATEE" | "EVALUATOR">(
    "ALL",
  );

  const workbenchQuery = useQuery({
    queryKey: ["evaluation", companyId, "participation-workbench"],
    enabled: hasEmployee && Boolean(companyId),
    queryFn: () => getEvaluationParticipationWorkbench(companyId),
  });

  const data = workbenchQuery.data;
  const evaluateeAssignments = useMemo(
    () =>
      (data?.assignments ?? []).filter(
        (item) => item.participationRole === "EVALUATEE",
      ),
    [data?.assignments],
  );
  const evaluatorAssignments = useMemo(
    () =>
      (data?.assignments ?? []).filter(
        (item) => item.participationRole === "EVALUATOR",
      ),
    [data?.assignments],
  );
  const hasEvaluatee = evaluateeAssignments.length > 0;
  const hasEvaluator = evaluatorAssignments.length > 0;

  const tabbedEvaluatorList = useMemo(() => {
    if (evaluatorTab === "ALL_EVALUATEE" || evaluatorTab === "MY_CYCLES") {
      return [];
    }
    return evaluatorAssignments.filter(
      (item) => item.participationBucket === evaluatorTab,
    );
  }, [evaluatorAssignments, evaluatorTab]);

  if (!hasEmployee) {
    return (
      <main className="mx-auto max-w-3xl space-y-5 pb-8" dir="rtl" role="alert">
        <header className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
          <p className="text-sm font-semibold text-primary">ارزیابی</p>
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
    <main className="mx-auto max-w-5xl space-y-5 pb-10" dir="rtl">
      <PageHeader
        eyebrow="ارزیابی"
        title="کارتابل مشارکت"
        description={
          employeeName
            ? `${employeeName} عزیز، وضعیت دوره‌ها، مهلت‌ها و تخصیص‌های ارزیابی شما در این صفحه نمایش داده می‌شود.`
            : "وضعیت دوره‌ها، مهلت‌ها و تخصیص‌های ارزیابی شما در این صفحه نمایش داده می‌شود."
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
      ) : data ? (
        <>
          <CycleContextSection cycleContext={data.cycleContext} />

          {(hasEvaluatee || hasEvaluator) && (
            <div className="flex flex-wrap gap-2">
              <FilterChip
                active={roleView === "ALL"}
                onClick={() => setRoleView("ALL")}
              >
                همه نقش‌ها
              </FilterChip>
              {hasEvaluatee ? (
                <FilterChip
                  active={roleView === "EVALUATEE"}
                  onClick={() => setRoleView("EVALUATEE")}
                >
                  نمای ارزیابی‌شونده
                </FilterChip>
              ) : null}
              {hasEvaluator ? (
                <FilterChip
                  active={roleView === "EVALUATOR"}
                  onClick={() => setRoleView("EVALUATOR")}
                >
                  نمای ارزیاب
                </FilterChip>
              ) : null}
            </div>
          )}

          {(roleView === "ALL" || roleView === "EVALUATEE") && hasEvaluatee ? (
            <EvaluateeWorkbenchSection
              primary={data.primaryEvaluateeAssignment}
              assignments={evaluateeAssignments}
            />
          ) : null}

          {(roleView === "ALL" || roleView === "EVALUATOR") && hasEvaluator ? (
            <EvaluatorWorkbenchSection
              summary={data.summary}
              assignments={evaluatorAssignments}
              tab={evaluatorTab}
              onTabChange={setEvaluatorTab}
              tabbedList={tabbedEvaluatorList}
            />
          ) : null}

          {!hasEvaluatee && !hasEvaluator ? (
            <section className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center">
              <h2 className="font-semibold text-text-primary">
                هنوز تخصیص ارزیابی برای شما ثبت نشده است
              </h2>
              <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-text-secondary">
                پس از تعیین شما در یک دوره، وضعیت مراحل و مهلت‌ها اینجا نمایش
                داده می‌شود.
              </p>
            </section>
          ) : null}
        </>
      ) : null}
    </main>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
        active
          ? "bg-primary text-white"
          : "border border-border bg-surface text-text-secondary hover:border-primary/40"
      }`}
    >
      {children}
    </button>
  );
}

function CycleContextSection({
  cycleContext,
}: {
  cycleContext: {
    activeCycle: EvaluationCycle | null;
    nextCycle: EvaluationCycle | null;
  };
}) {
  return (
    <section>
      <CycleSummaryCard
        title="دوره فعلی سازمان"
        cycle={cycleContext.activeCycle}
        emptyMessage="در حال حاضر دورهٔ فعالی برای شرکت تعریف نشده است."
      />
    </section>
  );
}

function CycleSummaryCard({
  title,
  cycle,
  emptyMessage,
  showSchedule = false,
}: {
  title: string;
  cycle: EvaluationCycle | null;
  emptyMessage: string;
  showSchedule?: boolean;
}) {
  return (
    <article className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
      <div className="flex items-center gap-2">
        <CalendarClock className="size-5 text-primary" aria-hidden="true" />
        <h2 className="font-bold text-text-primary">{title}</h2>
      </div>
      {!cycle ? (
        <p className="mt-4 text-sm text-text-secondary">{emptyMessage}</p>
      ) : (
        <div className="mt-4 space-y-2 text-sm">
          <p className="font-semibold text-text-primary">
            {cycle.name}{" "}
            <span className="text-xs font-normal text-text-secondary">
              (دوره {toFarsiNumber(String(cycle.cycleNumber))})
            </span>
          </p>
          <p className="text-text-secondary">
            وضعیت دوره:{" "}
            <span className="font-medium text-text-primary">
              {evaluationCycleStatusLabel(cycle.status)}
            </span>
          </p>
          <p className="text-xs text-text-secondary">
            {formatPersianDate(cycle.startDate)} — {formatPersianDate(cycle.endDate)}
          </p>
          {showSchedule ? (
            <ul className="mt-3 space-y-1 rounded-xl bg-background/80 p-3 text-xs text-text-secondary">
              {cyclePhaseScheduleLines(cycle).map((line) => (
                <li key={line.label}>
                  {line.label}: {formatPersianDateTime(line.at)}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      )}
    </article>
  );
}

function EvaluateeWorkbenchSection({
  primary,
  assignments,
}: {
  primary: EvaluationParticipationAssignment | null;
  assignments: EvaluationParticipationAssignment[];
}) {
  const hero = primary ?? assignments.find((a) => a.cycle?.status === "ACTIVE") ?? assignments[0];
  const currentWindow = hero ? currentPhaseWindow(hero) : null;
  const remaining =
    hero?.status === "CLOSED"
      ? null
      : formatRemainingDuration(hero?.currentPhaseRemainingMs);

  const buckets = {
    current: assignments.filter(
      (a) =>
        a.cycle?.status === "ACTIVE" &&
        (a.status === "ACTIVE" || a.status === "PENDING"),
    ),
    completed: assignments.filter((a) => a.status === "COMPLETED"),
    closed: assignments.filter((a) => a.status === "CLOSED"),
    future: assignments.filter(
      (a) => a.cycle?.status === "DRAFT" && a.status !== "CLOSED",
    ),
  };

  const showEvaluateeArchivePanel =
    buckets.completed.length > 0 ||
    buckets.closed.length > 0 ||
    buckets.future.length > 0 ||
    buckets.current.some((item) => item.id !== hero?.id);

  return (
    <section className="space-y-4">
      <header className="flex items-center gap-3">
        <UserRound className="size-5 text-primary" aria-hidden="true" />
        <div>
          <h2 className="text-lg font-bold text-text-primary">وضعیت فعلی من</h2>
          <p className="text-xs text-text-secondary">نمای ارزیابی‌شونده</p>
        </div>
      </header>

      {hero ? (
        <article className="rounded-2xl border border-primary/20 bg-primary-light/10 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-text-primary">
                {hero.cycle?.name ?? "دورهٔ ارزیابی"}
              </p>
              <p className="mt-1 text-xs text-text-secondary">
                وضعیت دوره: {evaluationCycleStatusLabel(hero.cycle?.status)} ·
                وضعیت ارزیابی من:{" "}
                <span
                  className={`inline-flex rounded-full px-2 py-0.5 font-semibold ${assignmentStatusBadgeClass(hero.status)}`}
                >
                  {evaluationAssignmentStatusLabel(hero.status)}
                </span>
              </p>
              {hero.status === "CLOSED" && hero.failedPhase ? (
                <p className="mt-2 text-xs text-danger">
                  مرحله انجام‌نشده: {evaluationPhaseLabel(hero.failedPhase)}
                  {formatAssignmentCloseReasonDetail(
                    hero.closeReason,
                    hero.closeReasonDetail,
                  )
                    ? ` — ${formatAssignmentCloseReasonDetail(hero.closeReason, hero.closeReasonDetail)}`
                    : ""}
                </p>
              ) : null}
            </div>
            <AssignmentWorkspaceLink assignment={hero} />
          </div>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <MetaItem label="مرحله فعلی" value={evaluationPhaseLabel(hero.currentPhase)} />
            <MetaItem
              label="مهلت مرحله"
              value={
                currentWindow
                  ? `${formatPersianDateTime(currentWindow.opensAt)} — ${formatPersianDateTime(currentWindow.closesAt)}`
                  : "—"
              }
            />
            <MetaItem
              label={hero.status === "CLOSED" ? "زمان بسته‌شدن" : "زمان باقی‌مانده"}
              value={
                hero.status === "CLOSED"
                  ? formatPersianDateTime(hero.closedAt)
                  : (remaining ?? "—")
              }
              highlight={Boolean(remaining && hero.phaseOverdue)}
            />
          </dl>
          <div className="mt-5">
            <h3 className="text-sm font-semibold text-text-primary">
              مراحل ارزیابی
            </h3>
            <div className="mt-3">
              <EvaluationPhaseTimeline
                phases={timelineFromAssignment(hero)}
                currentPhase={hero.currentPhase}
              />
            </div>
          </div>
        </article>
      ) : null}

      {showEvaluateeArchivePanel ? (
        <EvaluateeCyclesPanel buckets={buckets} primaryAssignmentId={hero?.id} />
      ) : null}
    </section>
  );
}

function MetaItem({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="rounded-xl border border-border/60 bg-surface/80 p-3">
      <dt className="text-xs text-text-secondary">{label}</dt>
      <dd
        className={`mt-1 text-sm font-medium ${highlight ? "text-danger" : "text-text-primary"}`}
      >
        {value}
      </dd>
    </div>
  );
}

function EvaluateeCyclesPanel({
  buckets,
  primaryAssignmentId,
}: {
  buckets: {
    current: EvaluationParticipationAssignment[];
    completed: EvaluationParticipationAssignment[];
    closed: EvaluationParticipationAssignment[];
    future: EvaluationParticipationAssignment[];
  };
  primaryAssignmentId?: string;
}) {
  const groups = [
    {
      key: "current",
      title: "سایر تخصیص‌های فعال",
      items: buckets.current.filter((item) => item.id !== primaryAssignmentId),
    },
    { key: "completed", title: "تکمیل‌شده", items: buckets.completed },
    { key: "closed", title: "ارزیابی‌های بسته‌شده", items: buckets.closed },
    { key: "future", title: "دوره‌های آینده", items: buckets.future },
  ].filter((g) => g.items.length > 0);

  if (!groups.length) {
    return null;
  }

  return (
    <article className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-center gap-2">
        <Layers3 className="size-5 text-primary" aria-hidden="true" />
        <h3 className="font-bold text-text-primary">دوره‌های من</h3>
      </div>
      <div className="mt-4 space-y-5">
        {groups.map((group) => (
          <div key={group.key}>
            <h4 className="text-sm font-semibold text-text-primary">
              {group.title}
            </h4>
            <ul className="mt-2 space-y-2">
              {group.items.map((assignment) => (
                <li key={assignment.id}>
                  <AssignmentRowCard assignment={assignment} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </article>
  );
}

function EvaluatorWorkbenchSection({
  summary,
  assignments,
  tab,
  onTabChange,
  tabbedList,
}: {
  summary: {
    active: number;
    pendingAction: number;
    completed: number;
    closed: number;
    nearDeadline: number;
  };
  assignments: EvaluationParticipationAssignment[];
  tab: WorkbenchTab;
  onTabChange: (tab: WorkbenchTab) => void;
  tabbedList: EvaluationParticipationAssignment[];
}) {
  const stats = [
    { label: "فعال", value: summary.active },
    { label: "در انتظار اقدام", value: summary.pendingAction },
    { label: "نزدیک مهلت", value: summary.nearDeadline },
    { label: "تکمیل‌شده", value: summary.completed },
    { label: "بسته‌شده", value: summary.closed },
  ];

  return (
    <section className="space-y-4">
      <header>
        <h2 className="text-lg font-bold text-text-primary">ارزیابی‌های من</h2>
        <p className="text-xs text-text-secondary">نمای ارزیاب</p>
      </header>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-border bg-surface p-3 text-center"
          >
            <p className="text-lg font-bold text-text-primary">
              {toFarsiNumber(String(stat.value))}
            </p>
            <p className="text-xs text-text-secondary">{stat.label}</p>
          </div>
        ))}
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {evaluatorTabs.map((item) => (
          <FilterChip
            key={item.id}
            active={tab === item.id}
            onClick={() => onTabChange(item.id)}
          >
            {item.label}
          </FilterChip>
        ))}
      </div>

      {tabbedList.length ? (
        <ul className="space-y-3">
          {tabbedList.map((assignment) => (
            <li key={assignment.id}>
              <AssignmentRowCard assignment={assignment} showEvaluatee />
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-text-secondary">
          در این تب تخصیصی یافت نشد.
        </p>
      )}

      {tab === "CLOSED" && tabbedList.length ? (
        <p className="text-xs leading-5 text-text-secondary">
          برای هر مورد بسته‌شده، مرحله انجام‌نشده و علت بسته‌شدن از سرور
          دریافت شده است.
        </p>
      ) : null}
    </section>
  );
}

function AssignmentRowCard({
  assignment,
  showEvaluatee = false,
}: {
  assignment: EvaluationParticipationAssignment;
  showEvaluatee?: boolean;
}) {
  const otherParty = showEvaluatee ? assignment.evaluatee?.name : undefined;
  const phaseLabel = evaluationPhaseLabel(assignment.currentPhase);
  const remaining =
    assignment.status === "CLOSED"
      ? null
      : formatRemainingDuration(assignment.currentPhaseRemainingMs);
  const currentWindow = currentPhaseWindow(assignment);

  return (
    <article className="rounded-xl border border-border bg-background/40 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-text-primary">
              {showEvaluatee && otherParty
                ? otherParty
                : (assignment.cycle?.name ?? "دورهٔ ارزیابی")}
            </h3>
            {assignment.relationship ? (
              <span className="rounded-full bg-primary-light/30 px-2 py-0.5 text-xs text-primary">
                {relationshipLabels[assignment.relationship] ??
                  assignment.relationship}
              </span>
            ) : null}
            <span
              className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${assignmentStatusBadgeClass(assignment.status)}`}
            >
              {evaluationAssignmentStatusLabel(assignment.status)}
            </span>
          </div>
          <p className="mt-1 text-xs text-text-secondary">
            دوره {toFarsiNumber(String(assignment.cycle?.cycleNumber ?? "—"))} ·
            {showEvaluatee && assignment.cycle?.name
              ? ` ${assignment.cycle.name} ·`
              : ""}{" "}
            مرحله: {phaseLabel}
            {assignment.cycle?.status
              ? ` · وضعیت دوره: ${evaluationCycleStatusLabel(assignment.cycle.status)}`
              : ""}
          </p>
          {assignment.status === "CLOSED" ? (
            <p className="mt-2 text-xs text-danger">
              {assignment.failedPhase
                ? `مرحله انجام‌نشده: ${evaluationPhaseLabel(assignment.failedPhase)}`
                : null}
              {formatAssignmentCloseReasonDetail(
                assignment.closeReason,
                assignment.closeReasonDetail,
              )
                ? ` — ${formatAssignmentCloseReasonDetail(assignment.closeReason, assignment.closeReasonDetail)}`
                : null}
              {assignment.closedAt
                ? ` · بسته‌شده: ${formatPersianDateTime(assignment.closedAt)}`
                : null}
            </p>
          ) : (
            <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-secondary">
              {currentWindow ? (
                <span className="inline-flex items-center gap-1">
                  <Clock3 className="size-3.5" aria-hidden="true" />
                  مهلت: {formatPersianDateTime(currentWindow.closesAt)}
                </span>
              ) : null}
              {remaining ? (
                <span
                  className={
                    assignment.phaseOverdue
                      ? "font-semibold text-danger"
                      : "text-primary"
                  }
                >
                  {remaining}
                </span>
              ) : null}
              {assignment.phaseOverdue ? (
                <span className="font-semibold text-danger">
                  مهلت گذشته — در انتظار پردازش سیستم
                </span>
              ) : null}
            </p>
          )}
        </div>
        <AssignmentWorkspaceLink assignment={assignment} />
      </div>
    </article>
  );
}

function AssignmentWorkspaceLink({
  assignment,
}: {
  assignment: EvaluationParticipationAssignment;
}) {
  const tab = participationAssignmentTab(assignment);
  const cta = participationAssignmentCta(assignment, tab);
  return (
    <Link
      to={`/evaluation/assignments/${encodeURIComponent(assignment.id)}?tab=${tab}`}
      className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
    >
      {cta}
      <span aria-hidden="true">←</span>
    </Link>
  );
}

function participationAssignmentTab(
  assignment: EvaluationParticipationAssignment,
): AssignmentWorkspaceTab {
  if (
    assignment.status === "COMPLETED" &&
    assignment.participationRole === "EVALUATEE"
  ) {
    return "RESULT";
  }
  if (assignment.status === "CLOSED") {
    return defaultTabForPhase(assignment.failedPhase ?? assignment.currentPhase);
  }
  return defaultTabForPhase(assignment.currentPhase);
}

function participationAssignmentCta(
  assignment: EvaluationParticipationAssignment,
  tab: AssignmentWorkspaceTab,
): string {
  if (assignment.status === "CLOSED") {
    return "مشاهدهٔ سابقه";
  }
  if (
    assignment.currentPhase === "INITIAL" &&
    (assignment.phaseOverdue ||
      assignment.phaseTimeline?.find((p) => p.phase === "INITIAL")?.status ===
        "EXPIRED")
  ) {
    return "مشاهدهٔ جزئیات";
  }
  if (tab === "RESULT") {
    return "مشاهدهٔ نتیجه";
  }
  if (tab === "INITIAL") {
    return assignment.participationRole === "EVALUATEE"
      ? "ادامه: اهداف و خودارزیابی"
      : "ادامه: اهداف و توافق";
  }
  if (tab === "DURING") {
    return "ادامه: حین دوره";
  }
  if (tab === "FINAL") {
    return "ادامه: فرم نهایی";
  }
  return "ادامهٔ تخصیص";
}