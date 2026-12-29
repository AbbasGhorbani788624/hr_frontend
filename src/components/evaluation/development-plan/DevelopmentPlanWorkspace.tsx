import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  type DevelopmentHorizon,
  confirmDevelopmentPlan,
  generateDevelopmentActions,
  getDevelopmentPlan,
  requestDevelopmentPlan,
  patchDevelopmentActionDates,
  patchDevelopmentActionProgress,
} from "../../../evaluation/developmentPlanApi";
import { invalidateParticipationWorkbench } from "../../../evaluation/evaluationParticipationQueryKeys";
import { getApiErrorMessage } from "../../../lib/api";
import {
  DevelopmentPlanActionsSection,
  useDevelopmentPlanDateDraft,
  useDevelopmentPlanPrerequisiteDraft,
} from "./DevelopmentPlanActionsSection";
import {
  buildActionPatchPayload,
  buildDateDraftFromPlan,
} from "./developmentPlanActionUtils";
import {
  autoFixDevelopmentPlanScheduling,
  buildAutoAlignedDateDraft,
} from "./developmentPlanSchedulingFix";
import { DevelopmentPlanFocusAreas } from "./DevelopmentPlanFocusAreas";
import { DevelopmentPlanGenerateForm } from "./DevelopmentPlanGenerateForm";
import { DevelopmentPlanIdentityBar } from "./DevelopmentPlanIdentityBar";
import { DevelopmentPlanGeneratingBanner, DevelopmentPlanLoadingSkeleton } from "./DevelopmentPlanLoadingSkeleton";
import { DevelopmentPlanRecommendations } from "./DevelopmentPlanRecommendations";
import { DevelopmentPlanStepper } from "./DevelopmentPlanStepper";
import { DevelopmentPlanSummary } from "./DevelopmentPlanSummary";
import { buildDevelopmentPlanNarrativeViewModel } from "./developmentPlanNarrativeViewModel";
import { buildDevelopmentPlanStepperModel } from "./developmentPlanStepperState";
import {
  formatDevelopmentPlanActionsError,
  formatDevelopmentPlanNarrativeError,
} from "../../../evaluation/developmentPlanDisplay";

export function DevelopmentPlanWorkspace({
  companyId,
  assignmentId,
}: {
  companyId: string;
  assignmentId: string;
}) {
  const queryClient = useQueryClient();
  const [contextNotes, setContextNotes] = useState("");
  const [horizon, setHorizon] = useState<DevelopmentHorizon>("THREE_TO_SIX_MONTHS");
  const query = useQuery({
    queryKey: ["evaluation", companyId, assignmentId, "development-plan"],
    queryFn: () => getDevelopmentPlan(companyId, assignmentId),
    enabled: Boolean(companyId && assignmentId),
    refetchInterval: (ctx) => {
      const status = ctx.state.data?.status;
      if (status === "GENERATING_NARRATIVE" || status === "GENERATING_ACTIONS") {
        return 4000;
      }
      return false;
    },
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({
      queryKey: ["evaluation", companyId, assignmentId, "development-plan"],
    });
    void queryClient.invalidateQueries({
      queryKey: ["evaluation", companyId, "development-plan-summaries"],
    });
    void invalidateParticipationWorkbench(queryClient, companyId);
  };

  const requestMutation = useMutation({
    mutationFn: () => requestDevelopmentPlan(companyId, assignmentId),
    onSuccess: () => {
      toast.success("درخواست ثبت شد؛ پیش‌نویس برنامه در حال آماده‌سازی است.");
      invalidate();
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "ثبت درخواست برنامه توسعه ناموفق بود."));
    },
  });

  const generateMutation = useMutation({
    mutationFn: () =>
      generateDevelopmentActions(companyId, assignmentId, {
        contextNotes,
        horizon,
      }),
    onSuccess: (nextPlan) => {
      toast.success("اقدامات تولید شد؛ تاریخ‌ها خودکار تنظیم شدند — در صورت نیاز ویرایش و تأیید کنید.");
      setDateDraft(buildAutoAlignedDateDraft(nextPlan));
      invalidate();
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "تولید اقدامات ناموفق بود."));
    },
  });

  const progressMutation = useMutation({
    mutationFn: ({
      actionId,
      progressPercent,
    }: {
      actionId: string;
      progressPercent: number;
    }) =>
      patchDevelopmentActionProgress(
        companyId,
        assignmentId,
        actionId,
        progressPercent,
      ),
    onSuccess: () => invalidate(),
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "ثبت پیشرفت ناموفق بود."));
    },
  });

  const plan = query.data;
  const [dateDraft, setDateDraft] = useDevelopmentPlanDateDraft(plan);
  const [prerequisiteDraft, setPrerequisiteDraft] =
    useDevelopmentPlanPrerequisiteDraft(plan);

  const finalizePlanMutation = useMutation({
    mutationFn: async () => {
      if (!plan) {
        throw new Error("برنامه یافت نشد");
      }
      const alignedDraft = autoFixDevelopmentPlanScheduling(
        plan,
        dateDraft,
        prerequisiteDraft,
      );
      const updates = buildActionPatchPayload(
        plan,
        alignedDraft,
        prerequisiteDraft,
      );
      await patchDevelopmentActionDates(companyId, assignmentId, updates);
      return confirmDevelopmentPlan(companyId, assignmentId);
    },
    onSuccess: (nextPlan) => {
      toast.success("برنامه ذخیره و تأیید شد؛ از این پس فقط پیشرفت قابل ویرایش است.");
      setDateDraft(buildDateDraftFromPlan(nextPlan));
      invalidate();
    },
    onError: (error) => {
      toast.error(
        getApiErrorMessage(error, "ذخیره زمان‌بندی یا تأیید برنامه ناموفق بود."),
      );
    },
  });

  const narrativeViewModel = useMemo(
    () => buildDevelopmentPlanNarrativeViewModel(plan?.planContent ?? null),
    [plan?.planContent],
  );
  const hasNarrative = narrativeViewModel != null;

  const stepperModel = useMemo(
    () =>
      plan
        ? buildDevelopmentPlanStepperModel(plan, hasNarrative)
        : null,
    [plan, hasNarrative],
  );

  if (query.isLoading) {
    return <DevelopmentPlanLoadingSkeleton />;
  }

  if (query.error) {
    return (
      <p className="text-sm text-danger" role="alert">
        {getApiErrorMessage(query.error, "دریافت برنامه توسعه ناموفق بود.")}
      </p>
    );
  }

  if (!plan) {
    return (
      <p className="text-sm text-text-secondary" role="status">
        برنامه توسعه در دسترس نیست.
      </p>
    );
  }

  const canEditAsEvaluatee = Boolean(plan.canWrite);

  if (plan.status === "NOT_REQUESTED") {
    return (
      <div className="space-y-5">
        {stepperModel ? <DevelopmentPlanStepper model={stepperModel} /> : null}
        <DevelopmentPlanRequestPanel
          canRequest={canEditAsEvaluatee}
          busy={requestMutation.isPending}
          onRequest={() => requestMutation.mutate()}
          cycleTitle={plan.assignment?.cycleTitle}
          evaluatorName={plan.assignment?.evaluatorName}
        />
      </div>
    );
  }

  const narrativeMissingAfterReady =
    plan.status === "NARRATIVE_READY" && !hasNarrative;
  const showGenerateForm =
    canEditAsEvaluatee && plan.status === "NARRATIVE_READY" && hasNarrative;

  const showActionsStickyPad =
    plan.actions.length > 0 &&
    canEditAsEvaluatee &&
    plan.status === "ACTIONS_DRAFT";

  const narrativeErrorMessage = formatDevelopmentPlanNarrativeError(
    plan.narrativeError,
  );
  const actionsErrorMessage = formatDevelopmentPlanActionsError(plan.actionsError);
  const showNarrativeErrorAlert =
    narrativeErrorMessage != null &&
    plan.status !== "GENERATING_NARRATIVE" &&
    (plan.status === "FAILED" ||
      (plan.status === "NARRATIVE_READY" && !hasNarrative));
  const showActionsErrorAlert =
    actionsErrorMessage != null &&
    plan.status !== "GENERATING_ACTIONS" &&
    (plan.status === "NARRATIVE_READY" || plan.status === "ACTIONS_DRAFT");

  return (
    <div className={`space-y-6 ${showActionsStickyPad ? "pb-28" : "pb-8"}`}>
      <DevelopmentPlanIdentityBar plan={plan} />
      {stepperModel ? <DevelopmentPlanStepper model={stepperModel} /> : null}

      {plan.status === "GENERATING_NARRATIVE" ? (
        <DevelopmentPlanGeneratingBanner phase="narrative" />
      ) : null}
      {plan.status === "GENERATING_ACTIONS" ? (
        <DevelopmentPlanGeneratingBanner phase="actions" />
      ) : null}

      {showNarrativeErrorAlert ? (
        <DevelopmentPlanPhaseErrorAlert
          title="تهیه پیش‌نویس برنامه"
          message={narrativeErrorMessage}
          retryLabel="درخواست مجدد برنامه پیشنهادی"
          retryPending={requestMutation.isPending}
          onRetry={
            canEditAsEvaluatee ? () => requestMutation.mutate() : undefined
          }
        />
      ) : null}

      {showActionsErrorAlert ? (
        <DevelopmentPlanPhaseErrorAlert
          title="تولید اقدامات اجرایی"
          message={actionsErrorMessage}
          retryLabel="تلاش مجدد تولید اقدامات"
          retryPending={generateMutation.isPending}
          onRetry={
            canEditAsEvaluatee && hasNarrative
              ? () => generateMutation.mutate()
              : undefined
          }
        />
      ) : null}

      {canEditAsEvaluatee &&
      plan.status === "FAILED" &&
      !showNarrativeErrorAlert ? (
        <button
          type="button"
          disabled={requestMutation.isPending}
          onClick={() => requestMutation.mutate()}
          className="rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50"
        >
          {requestMutation.isPending ? "در حال تلاش…" : "درخواست مجدد برنامه پیشنهادی"}
        </button>
      ) : null}

      {narrativeMissingAfterReady ? (
        <section className="rounded-xl border border-danger/30 bg-danger/5 p-4">
          <h2 className="text-base font-bold text-text-primary">برنامه پیشنهادی</h2>
          <p className="mt-2 text-sm leading-7 text-text-secondary">
            پیش‌نویس برنامه خالی یا ناقص است. دوباره درخواست برنامه پیشنهادی دهید.
          </p>
          {canEditAsEvaluatee ? (
            <button
              type="button"
              disabled={requestMutation.isPending}
              onClick={() => requestMutation.mutate()}
              className="mt-3 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50"
            >
              {requestMutation.isPending ? "در حال تلاش…" : "درخواست مجدد برنامه پیشنهادی"}
            </button>
          ) : null}
        </section>
      ) : null}

      {narrativeViewModel && plan.status !== "GENERATING_NARRATIVE" ? (
        <div className="space-y-6">
          <DevelopmentPlanSummary
            model={narrativeViewModel}
            narrativeTitle={narrativeViewModel.narrativeTitle}
          />
          <DevelopmentPlanFocusAreas focusAreas={narrativeViewModel.focusAreas} />
          <DevelopmentPlanRecommendations
            items={narrativeViewModel.supplementalRecommendations}
          />
        </div>
      ) : null}

      {showGenerateForm ? (
        <DevelopmentPlanGenerateForm
          contextNotes={contextNotes}
          horizon={horizon}
          busy={generateMutation.isPending}
          onContextNotesChange={setContextNotes}
          onHorizonChange={setHorizon}
          onSubmit={() => generateMutation.mutate()}
        />
      ) : null}

      {plan.actions.length > 0 ? (
        <DevelopmentPlanActionsSection
          plan={plan}
          readOnly={!canEditAsEvaluatee}
          dateDraft={dateDraft}
          prerequisiteDraft={prerequisiteDraft}
          onDateDraftChange={(actionId, patch) =>
            setDateDraft((prev) => ({
              ...prev,
              [actionId]: {
                startDate:
                  patch.startDate ??
                  prev[actionId]?.startDate ??
                  plan.actions.find((a) => a.id === actionId)?.startDate ??
                  "",
                endDate:
                  patch.endDate ??
                  prev[actionId]?.endDate ??
                  plan.actions.find((a) => a.id === actionId)?.endDate ??
                  "",
              },
            }))
          }
          onPrerequisiteDraftChange={(actionId, prerequisiteActionId) =>
            setPrerequisiteDraft(actionId, prerequisiteActionId)
          }
          confirming={finalizePlanMutation.isPending}
          onConfirmPlan={() => finalizePlanMutation.mutate()}
          onProgressCommit={(actionId, progressPercent) =>
            progressMutation.mutate({ actionId, progressPercent })
          }
        />
      ) : null}

    </div>
  );
}

function DevelopmentPlanPhaseErrorAlert({
  title,
  message,
  retryLabel,
  retryPending,
  onRetry,
}: {
  title: string;
  message: string;
  retryLabel: string;
  retryPending: boolean;
  onRetry?: () => void;
}) {
  return (
    <div
      className="rounded-xl border border-danger/30 bg-danger/5 px-4 py-3"
      role="alert"
    >
      <h2 className="text-sm font-bold text-text-primary">{title}</h2>
      <p className="mt-2 text-sm leading-7 text-danger">{message}</p>
      {onRetry ? (
        <button
          type="button"
          disabled={retryPending}
          onClick={onRetry}
          className="mt-3 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50"
        >
          {retryPending ? "در حال تلاش…" : retryLabel}
        </button>
      ) : null}
    </div>
  );
}

function DevelopmentPlanRequestPanel({
  canRequest,
  busy,
  onRequest,
  cycleTitle,
  evaluatorName,
}: {
  canRequest: boolean;
  busy: boolean;
  onRequest: () => void;
  cycleTitle?: string | null;
  evaluatorName?: string | null;
}) {
  return (
    <section className="rounded-xl border border-primary/20 bg-surface/80 p-5">
      <h2 className="text-base font-bold text-text-primary">شروع برنامه توسعه</h2>
      <p className="mt-2 text-sm leading-8 text-text-secondary">
        {cycleTitle ? (
          <>
            دوره:{" "}
            <span className="font-semibold text-text-primary">{cycleTitle}</span>
            .{" "}
          </>
        ) : null}
        پس از انتشار تحلیل نهایی، ابتدا درخواست «برنامه پیشنهادی» ثبت می‌شود؛ سپس
        پس از مرور تحلیل، آمادگی برای اقدامات و تولید اقدامات اجرایی انجام می‌شود.
      </p>
      {evaluatorName ? (
        <p className="mt-2 text-sm text-text-secondary">
          ارزیاب: <span className="font-semibold">{evaluatorName}</span>
        </p>
      ) : null}
      {canRequest ? (
        <button
          type="button"
          disabled={busy}
          onClick={onRequest}
          className="mt-4 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50"
        >
          {busy ? "در حال ثبت درخواست…" : "درخواست برنامه پیشنهادی"}
        </button>
      ) : (
        <p className="mt-3 text-sm text-text-secondary">
          پس از درخواست توسط ارزیابی‌شونده، می‌توانید پیشرفت را اینجا دنبال کنید.
        </p>
      )}
    </section>
  );
}