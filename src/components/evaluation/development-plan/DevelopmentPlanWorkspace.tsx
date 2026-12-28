import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  type DevelopmentHorizon,
  confirmDevelopmentPlan,
  generateDevelopmentActions,
  getDevelopmentPlan,
  requestDevelopmentPlan,
  requestDevelopmentPlanActions,
  patchDevelopmentActionDates,
  patchDevelopmentActionProgress,
} from "../../../evaluation/developmentPlanApi";
import { getApiErrorMessage } from "../../../lib/api";
import { DevelopmentPlanGanttTable } from "./DevelopmentPlanGanttTable";
import { DevelopmentPlanActionFooter, DevelopmentPlanDesktopStickyActionBar, DevelopmentPlanStickyActionBar } from "./DevelopmentPlanActionFooter";
import { DevelopmentPlanFocusAreas } from "./DevelopmentPlanFocusAreas";
import { DevelopmentPlanGenerateForm } from "./DevelopmentPlanGenerateForm";
import { DevelopmentPlanIdentityBar } from "./DevelopmentPlanIdentityBar";
import { DevelopmentPlanGeneratingBanner, DevelopmentPlanLoadingSkeleton } from "./DevelopmentPlanLoadingSkeleton";
import { DevelopmentPlanRecommendations } from "./DevelopmentPlanRecommendations";
import { DevelopmentPlanStepper } from "./DevelopmentPlanStepper";
import { DevelopmentPlanSummary } from "./DevelopmentPlanSummary";
import { buildDevelopmentPlanNarrativeViewModel } from "./developmentPlanNarrativeViewModel";
import { buildDevelopmentPlanStepperModel } from "./developmentPlanStepperState";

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
  const [dateDraft, setDateDraft] = useState<
    Record<string, { startDate: string; endDate: string }>
  >({});
  const [stickyCtaVisible, setStickyCtaVisible] = useState(false);
  const readinessCtaRef = useRef<HTMLElement>(null);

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
    void queryClient.invalidateQueries({
      queryKey: ["evaluation", companyId, "participation-workbench"],
    });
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

  const requestActionsMutation = useMutation({
    mutationFn: () => requestDevelopmentPlanActions(companyId, assignmentId),
    onSuccess: () => {
      toast.success("آمادگی برای تدوین اقدامات ثبت شد.");
      invalidate();
    },
    onError: (error) => {
      toast.error(
        getApiErrorMessage(error, "ثبت تأیید آمادگی ناموفق بود."),
      );
    },
  });

  const generateMutation = useMutation({
    mutationFn: () =>
      generateDevelopmentActions(companyId, assignmentId, {
        contextNotes,
        horizon,
      }),
    onSuccess: (plan) => {
      toast.success("اقدامات تولید شد؛ تاریخ‌ها را بازبینی و تأیید کنید.");
      const draft: Record<string, { startDate: string; endDate: string }> = {};
      for (const action of plan.actions) {
        draft[action.id] = {
          startDate: action.startDate,
          endDate: action.endDate,
        };
      }
      setDateDraft(draft);
      invalidate();
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "تولید اقدامات ناموفق بود."));
    },
  });

  const saveDatesMutation = useMutation({
    mutationFn: (updates: { actionId: string; startDate: string; endDate: string }[]) =>
      patchDevelopmentActionDates(companyId, assignmentId, updates),
    onSuccess: () => {
      toast.success("تاریخ‌ها ذخیره شد.");
      invalidate();
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "ذخیره تاریخ‌ها ناموفق بود."));
    },
  });

  const confirmMutation = useMutation({
    mutationFn: () => confirmDevelopmentPlan(companyId, assignmentId),
    onSuccess: () => {
      toast.success("برنامه تأیید شد؛ از این پس فقط پیشرفت قابل ویرایش است.");
      invalidate();
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "تأیید برنامه ناموفق بود."));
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

  const showRequestActionsPanel = Boolean(
    plan &&
      plan.canWrite &&
      plan.status === "NARRATIVE_READY" &&
      hasNarrative &&
      !plan.actionsRequested,
  );

  useEffect(() => {
    const target = readinessCtaRef.current;
    if (!target || !showRequestActionsPanel) {
      setStickyCtaVisible(false);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        setStickyCtaVisible(!entry.isIntersecting);
      },
      { root: null, threshold: 0, rootMargin: "0px" },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [showRequestActionsPanel, plan?.updatedAt]);

  const dateUpdates = useMemo(() => {
    if (!plan) {
      return [];
    }
    return plan.actions.map((action) => {
      const draft = dateDraft[action.id] ?? {
        startDate: action.startDate,
        endDate: action.endDate,
      };
      return {
        actionId: action.id,
        startDate: draft.startDate,
        endDate: draft.endDate,
      };
    });
  }, [dateDraft, plan]);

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
    canEditAsEvaluatee &&
    plan.status === "NARRATIVE_READY" &&
    Boolean(plan.actionsRequested);

  const readinessBusy = requestActionsMutation.isPending;

  return (
    <div className="space-y-6 pb-20 sm:pb-8">
      <DevelopmentPlanIdentityBar plan={plan} />
      {stepperModel ? <DevelopmentPlanStepper model={stepperModel} /> : null}

      {plan.status === "GENERATING_NARRATIVE" ? (
        <DevelopmentPlanGeneratingBanner phase="narrative" />
      ) : null}
      {plan.status === "GENERATING_ACTIONS" ? (
        <DevelopmentPlanGeneratingBanner phase="actions" />
      ) : null}

      {(plan.narrativeError || plan.actionsError) && (
        <div
          className="rounded-xl border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger"
          role="alert"
        >
          {plan.narrativeError ?? plan.actionsError}
        </div>
      )}

      {canEditAsEvaluatee && plan.status === "FAILED" ? (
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

      {showRequestActionsPanel ? (
        <DevelopmentPlanActionFooter
          ref={readinessCtaRef}
          title="مرحله بعد: تدوین اقدامات توسعه‌ای"
          description="پس از بررسی پیش‌نویس تحلیل، آمادگی ورود به مرحله تدوین اقدامات توسعه‌ای را تأیید کنید."
          buttonLabel="تأیید آمادگی برای اقدامات"
          busy={readinessBusy}
          onAction={() => requestActionsMutation.mutate()}
        />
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
        <section className="space-y-4" aria-labelledby="dev-plan-actions-table">
          <h2 id="dev-plan-actions-table" className="text-base font-bold text-text-primary">
            اقدامات اجرایی
          </h2>
          <DevelopmentPlanGanttTable
            plan={plan}
            readOnly={!canEditAsEvaluatee}
            dateDraft={dateDraft}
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
            onProgressChange={(actionId, progressPercent) =>
              progressMutation.mutate({ actionId, progressPercent })
            }
          />

          {canEditAsEvaluatee && plan.status === "ACTIONS_DRAFT" ? (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={saveDatesMutation.isPending}
                onClick={() => saveDatesMutation.mutate(dateUpdates)}
                className="rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold"
              >
                ذخیره تاریخ‌ها
              </button>
              <button
                type="button"
                disabled={confirmMutation.isPending}
                onClick={() => confirmMutation.mutate()}
                className="rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white"
              >
                تأیید نهایی برنامه
              </button>
            </div>
          ) : null}
        </section>
      ) : null}

      <DevelopmentPlanStickyActionBar
        buttonLabel="تأیید آمادگی برای اقدامات"
        busy={readinessBusy}
        onAction={() => requestActionsMutation.mutate()}
        visible={showRequestActionsPanel && stickyCtaVisible}
      />
      <DevelopmentPlanDesktopStickyActionBar
        buttonLabel="تأیید آمادگی برای اقدامات"
        busy={readinessBusy}
        onAction={() => requestActionsMutation.mutate()}
        visible={showRequestActionsPanel && stickyCtaVisible}
      />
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