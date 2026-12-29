import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import type { DevelopmentPlan } from "../../../evaluation/developmentPlanApi";
import {
  buildDateDraftFromPlan,
  computeActionSummaryStats,
  countUnsavedDateChanges,
  countUnsavedPrerequisiteChanges,
  type PrerequisiteDraftMap,
} from "./developmentPlanActionUtils";
import {
  filterSchedulingIssuesForDisplay,
  issuesByActionId,
  validateDevelopmentPlanScheduling,
} from "./developmentPlanActionValidation";
import { buildAutoAlignedDateDraft } from "./developmentPlanSchedulingFix";
import { DevelopmentPlanActionDetailModal } from "./DevelopmentPlanActionDetailModal";
import { DevelopmentPlanActionsListView } from "./DevelopmentPlanActionsListView";
import { DevelopmentPlanActionsStickyBar } from "./DevelopmentPlanActionsStickyBar";
import { DevelopmentPlanActionsSummaryStrip } from "./DevelopmentPlanActionsSummaryStrip";
import { DevelopmentPlanActionsTimelineView } from "./DevelopmentPlanActionsTimelineView";
import {
  developmentPlanHref,
  type DevelopmentPlanPageFrom,
} from "./developmentPlanRoutes";

export type ActionsViewMode = "list" | "timeline";

export function DevelopmentPlanActionsSection({
  plan,
  readOnly,
  dateDraft,
  prerequisiteDraft,
  onDateDraftChange,
  onPrerequisiteDraftChange,
  onConfirmPlan,
  confirming,
  onProgressCommit,
  openActionsOnPlanPage = false,
  planPageFrom = "participation",
}: {
  plan: DevelopmentPlan;
  readOnly: boolean;
  dateDraft: Record<string, { startDate: string; endDate: string }>;
  prerequisiteDraft: PrerequisiteDraftMap;
  onDateDraftChange: (
    actionId: string,
    patch: Partial<{ startDate: string; endDate: string }>,
  ) => void;
  onPrerequisiteDraftChange: (
    actionId: string,
    prerequisiteActionId: string | null,
  ) => void;
  onConfirmPlan: () => void;
  confirming: boolean;
  onProgressCommit?: (actionId: string, progressPercent: number) => void;
  /** از فهرست اقدامات: کلیک روی اقدام → صفحهٔ کامل برنامه (بدون آکاردئون/مودال). */
  openActionsOnPlanPage?: boolean;
  planPageFrom?: DevelopmentPlanPageFrom;
}) {
  const navigate = useNavigate();
  const isDraftPhase = plan.status === "ACTIONS_DRAFT";
  const isLocked = plan.status === "LOCKED";
  const showExecutionStats = isLocked;

  const [viewMode, setViewMode] = useState<ActionsViewMode>("list");
  const [expandedActionId, setExpandedActionId] = useState<string | null>(null);
  const [modalActionId, setModalActionId] = useState<string | null>(null);
  const [confirmArmed, setConfirmArmed] = useState(false);

  useEffect(() => {
    if (!isDraftPhase) {
      setConfirmArmed(false);
    }
  }, [isDraftPhase]);

  const displayIssues = useMemo(() => {
    if (!isDraftPhase) {
      return [];
    }
    return filterSchedulingIssuesForDisplay(
      validateDevelopmentPlanScheduling(plan, dateDraft, prerequisiteDraft),
    );
  }, [plan, dateDraft, prerequisiteDraft, isDraftPhase]);
  const issueMap = useMemo(
    () => issuesByActionId(displayIssues),
    [displayIssues],
  );
  const unsavedCount = useMemo(
    () =>
      countUnsavedDateChanges(plan, dateDraft) +
      countUnsavedPrerequisiteChanges(plan, prerequisiteDraft),
    [plan, dateDraft, prerequisiteDraft],
  );

  const stats = useMemo(
    () => computeActionSummaryStats(plan.actions),
    [plan.actions],
  );

  const issuesForAction = useCallback(
    (actionId: string) => issueMap.get(actionId) ?? [],
    [issueMap],
  );

  const openOnPlanPage = (actionId: string) => {
    navigate(
      developmentPlanHref(plan.assignmentId, planPageFrom, actionId),
    );
  };

  const goToPrerequisite = (actionId: string) => {
    if (openActionsOnPlanPage) {
      openOnPlanPage(actionId);
      return;
    }
    setViewMode("list");
    setExpandedActionId(actionId);
    requestAnimationFrame(() => {
      document
        .getElementById(`dev-plan-action-${actionId}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  };

  const toggleExpand = (actionId: string) => {
    setExpandedActionId((prev) => (prev === actionId ? null : actionId));
  };

  const handleOpenAction = (actionId: string) => {
    if (openActionsOnPlanPage) {
      openOnPlanPage(actionId);
      return;
    }
    setModalActionId(actionId);
  };

  const handleRowActivate = (actionId: string) => {
    if (openActionsOnPlanPage) {
      openOnPlanPage(actionId);
      return;
    }
    toggleExpand(actionId);
  };

  useEffect(() => {
    if (openActionsOnPlanPage || plan.actions.length === 0) {
      return;
    }
    const raw = window.location.hash.replace(/^#/, "");
    if (!raw.startsWith("dev-plan-action-")) {
      return;
    }
    const actionId = decodeURIComponent(raw.slice("dev-plan-action-".length));
    if (!plan.actions.some((row) => row.id === actionId)) {
      return;
    }
    setViewMode("list");
    setExpandedActionId(actionId);
    requestAnimationFrame(() => {
      document
        .getElementById(raw)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }, [openActionsOnPlanPage, plan.actions, plan.assignmentId]);

  return (
    <section className="space-y-4" aria-labelledby="dev-plan-actions-heading">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="dev-plan-actions-heading"
            className="text-base font-bold text-text-primary"
          >
            مدیریت اقدامات
          </h2>
          <p className="mt-1 text-sm text-text-secondary">
            {openActionsOnPlanPage
              ? "برای جزئیات و ثبت پیشرفت، روی هر اقدام کلیک کنید تا صفحهٔ کامل برنامه باز شود."
              : isDraftPhase
                ? "تاریخ‌ها با پیش‌نیاز و افق خودکار هم‌تراز می‌شوند؛ در صورت نیاز دستی هم ویرایش کنید."
                : "پیشرفت اقدامات را ثبت کنید."}
          </p>
        </div>
        <ViewModeTabs value={viewMode} onChange={setViewMode} />
      </div>

      <DevelopmentPlanActionsSummaryStrip
        total={stats.total}
        completed={stats.completed}
        inProgress={stats.inProgress}
        notStarted={stats.notStarted}
        averageProgress={stats.averageProgress}
        showExecutionProgress={showExecutionStats}
      />

      {viewMode === "list" ? (
        <DevelopmentPlanActionsListView
          plan={plan}
          dateDraft={dateDraft}
          prerequisiteDraft={prerequisiteDraft}
          isDraftPhase={isDraftPhase}
          readOnly={readOnly}
          expandedActionId={expandedActionId}
          openOnPlanPage={openActionsOnPlanPage}
          planPageFrom={planPageFrom}
          onToggleExpand={handleRowActivate}
          onOpenDetail={handleOpenAction}
          onGoToPrerequisite={goToPrerequisite}
          issuesForAction={issuesForAction}
        />
      ) : (
        <DevelopmentPlanActionsTimelineView
          plan={plan}
          dateDraft={dateDraft}
          isDraftPhase={isDraftPhase}
          onSelectAction={handleOpenAction}
        />
      )}

      {!openActionsOnPlanPage ? (
      <DevelopmentPlanActionDetailModal
        open={modalActionId != null}
        plan={plan}
        actionId={modalActionId}
        dateDraft={dateDraft}
        prerequisiteDraft={prerequisiteDraft}
        isDraftPhase={isDraftPhase}
        readOnly={readOnly}
        issues={modalActionId ? issuesForAction(modalActionId) : []}
        onClose={() => setModalActionId(null)}
        onDateDraftChange={onDateDraftChange}
        onPrerequisiteChange={onPrerequisiteDraftChange}
        onProgressCommit={isLocked ? onProgressCommit : undefined}
      />
      ) : null}

      {isDraftPhase && !readOnly ? (
        <DevelopmentPlanActionsStickyBar
          unsavedCount={unsavedCount}
          saving={confirming}
          confirming={confirming}
          confirmArmed={confirmArmed}
          onRequestConfirm={() => setConfirmArmed(true)}
          onCancelConfirm={() => setConfirmArmed(false)}
          onConfirmFinal={() => {
            onConfirmPlan();
            setConfirmArmed(false);
          }}
        />
      ) : null}
    </section>
  );
}

export function useDevelopmentPlanDateDraft(plan: DevelopmentPlan | undefined) {
  const [dateDraft, setDateDraft] = useState<
    Record<string, { startDate: string; endDate: string }>
  >({});

  useEffect(() => {
    if (!plan?.actions?.length) {
      return;
    }
    if (plan.status === "ACTIONS_DRAFT") {
      setDateDraft(buildAutoAlignedDateDraft(plan));
    } else {
      setDateDraft(buildDateDraftFromPlan(plan));
    }
  }, [plan?.id, plan?.updatedAt, plan?.status]);

  return [dateDraft, setDateDraft] as const;
}

export function useDevelopmentPlanPrerequisiteDraft(
  plan: DevelopmentPlan | undefined,
) {
  const [prerequisiteDraft, setPrerequisiteDraft] =
    useState<PrerequisiteDraftMap>({});

  useEffect(() => {
    if (plan?.id) {
      setPrerequisiteDraft({});
    }
  }, [plan?.id, plan?.updatedAt]);

  const setPrerequisite = (
    actionId: string,
    prerequisiteActionId: string | null,
  ) => {
    setPrerequisiteDraft((prev) => ({
      ...prev,
      [actionId]: prerequisiteActionId,
    }));
  };

  return [prerequisiteDraft, setPrerequisite] as const;
}

function ViewModeTabs({
  value,
  onChange,
}: {
  value: ActionsViewMode;
  onChange: (mode: ActionsViewMode) => void;
}) {
  return (
    <div
      className="inline-flex rounded-xl border border-border bg-background p-1 text-sm"
      role="tablist"
      aria-label="نمای اقدامات"
    >
      <TabButton
        active={value === "list"}
        onClick={() => onChange("list")}
        id="dev-plan-tab-list"
      >
        فهرست
      </TabButton>
      <TabButton
        active={value === "timeline"}
        onClick={() => onChange("timeline")}
        id="dev-plan-tab-timeline"
      >
        خط زمان
      </TabButton>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
  id,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  id: string;
}) {
  return (
    <button
      type="button"
      id={id}
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`rounded-lg px-3 py-1.5 font-semibold transition-colors ${
        active
          ? "bg-primary text-white shadow-sm"
          : "text-text-secondary hover:text-text-primary"
      }`}
    >
      {children}
    </button>
  );
}