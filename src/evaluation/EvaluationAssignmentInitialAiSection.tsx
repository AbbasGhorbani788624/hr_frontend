import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { toast } from "sonner";
import { SelfAssessmentAnalysisArtifact } from "../components/evaluation/SelfAssessmentAnalysisArtifact";
import { SelfAssessmentFormArtifact } from "../components/evaluation/SelfAssessmentFormArtifact";
import {
  postEvaluationAssignmentAiMessage,
  retryEvaluationSelfAssessmentAnalysis,
  submitEvaluationSelfAssessment,
  type EvaluationSelfAssessment,
} from "./api";
import { EvaluationAiChatFullscreenHost } from "../components/ai/EvaluationAiChatFullscreenHost";
import { EvaluationFormStructurePreview } from "../components/ai/EvaluationFormStructurePreview";
import { EvaluationAssignmentSharedAiChat } from "./EvaluationAssignmentSharedAiChat";
import {
  buildSelfAssessmentFormRequestMessage,
  evaluationAiConversationKey,
  evaluationAiMessagesKey,
  selfAssessmentFormNoteStorageKey,
  selfAssessmentIntentStorageKey,
} from "./evaluationAiChatKeys";
import {
  ASSIGNMENT_AI_OUTCOMES,
  formatAiRunSupportId,
  isSelfAssessmentAiProviderFailure,
} from "./evaluationAssignmentAiOutcome";
import { getEvaluationErrorMessage } from "./evaluationErrorCopy";
import {
  patchEvaluationSelfAssessmentCache,
  useEvaluationSelfAssessment,
} from "./hooks/useEvaluationSelfAssessment";
import { formatEvaluationAiMessageTime } from "./evaluationAiChatFormat";
import { evaluationSelfAssessmentKey } from "./evaluationAiChatKeys";
import { EVALUATION_SELF_ASSESSMENT_FORM_BUTTON_LABEL } from "./evaluationFormBuilderLabels";
import "@/ai-studio.css";

type Props = {
  companyId: string;
  assignmentId: string;
  closesAt: string | null;
  initialPhaseOpen: boolean;
  goalsAgreed: boolean;
  goalsAgreementLoading: boolean;
  isEvaluatee: boolean;
  isEvaluator: boolean;
  posterRole: "EVALUATEE" | "EVALUATOR" | null;
  posterName: string | null;
  composerDisabledReason?: string;
  /** Closed assignment: show agreed-goal chat/self-assessment history (read-only). */
  allowClosedHistory?: boolean;
};

export function EvaluationAssignmentInitialAiSection({
  companyId,
  assignmentId,
  closesAt,
  initialPhaseOpen,
  goalsAgreed,
  goalsAgreementLoading,
  isEvaluatee,
  isEvaluator,
  posterRole,
  posterName,
  composerDisabledReason,
  allowClosedHistory = false,
}: Props) {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const intentStartedRef = useRef(false);
  const [responses, setResponses] = useState<Record<string, unknown>>({});
  const [currentTime] = useState(() => Date.now());

  const assessmentQuery = useEvaluationSelfAssessment(
    companyId,
    assignmentId,
    goalsAgreed,
  );
  const assessment = assessmentQuery.data;

  useEffect(() => {
    setResponses(assessment?.responses ?? {});
  }, [assessment?.id, assessment?.updatedAt]);

  const canPostAi = initialPhaseOpen && Boolean(posterRole);
  const canEditForm =
    isEvaluatee &&
    initialPhaseOpen &&
    assessment?.displayStatus === "DRAFT";

  const startFormMutation = useMutation({
    mutationFn: (content: string) =>
      postEvaluationAssignmentAiMessage(companyId, assignmentId, { content }),
    onSuccess: async (result) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: evaluationAiMessagesKey(companyId, assignmentId),
        }),
        queryClient.invalidateQueries({
          queryKey: evaluationAiConversationKey(companyId, assignmentId),
        }),
        queryClient.invalidateQueries({
          queryKey: evaluationSelfAssessmentKey(companyId, assignmentId),
        }),
      ]);
      await queryClient.refetchQueries({
        queryKey: evaluationSelfAssessmentKey(companyId, assignmentId),
      });
      const fresh = queryClient.getQueryData<EvaluationSelfAssessment>(
        evaluationSelfAssessmentKey(companyId, assignmentId),
      );
      const hasPersistedDraft =
        fresh?.displayStatus === "DRAFT" &&
        (fresh.formSchema?.questions?.length ?? 0) > 0;

      if (hasPersistedDraft) {
        toast.success("فرم خودارزیابی آماده شد.");
        return;
      }

      if (
        isSelfAssessmentAiProviderFailure(result) ||
        result.outcome === ASSIGNMENT_AI_OUTCOMES.AI_FAILED
      ) {
        const supportId = formatAiRunSupportId(result.aiRunId);
        toast.error(
          supportId
            ? `سرویس هوش مصنوعی فرم را نساخت؛ پیام شما در گفتگو ذخیره است. شناسه پیگیری: ${supportId}`
            : "سرویس هوش مصنوعی فرم را نساخت؛ پیام شما در گفتگو ذخیره است. این از سمت شما نیست.",
        );
        return;
      }

      if (result.outcome === ASSIGNMENT_AI_OUTCOMES.FORM_CREATED) {
        toast.message(
          "درخواست ثبت شد؛ اگر فرم را نمی‌بینید، چند ثانیه بعد صفحه را رفرش کنید.",
        );
      }
    },
    onError: (error) =>
      toast.error(
        getEvaluationErrorMessage(error, "شروع خودارزیابی انجام نشد."),
      ),
  });

  const submitMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      submitEvaluationSelfAssessment(companyId, assignmentId, payload),
    onSuccess: async (data) => {
      patchEvaluationSelfAssessmentCache(
        queryClient,
        companyId,
        assignmentId,
        data,
      );
      await queryClient.invalidateQueries({
        queryKey: ["evaluation", companyId, "participation-workbench"],
      });
      toast.success("خودارزیابی ارسال شد. تحلیل هوش مصنوعی در حال انجام است.");
    },
    onError: (error) =>
      toast.error(getEvaluationErrorMessage(error, "ارسال خودارزیابی انجام نشد.")),
  });

  const retryAnalysisMutation = useMutation({
    mutationFn: () =>
      retryEvaluationSelfAssessmentAnalysis(companyId, assignmentId),
    onSuccess: (data) => {
      patchEvaluationSelfAssessmentCache(
        queryClient,
        companyId,
        assignmentId,
        data,
      );
    },
    onError: (error) =>
      toast.error(getEvaluationErrorMessage(error, "تحلیل مجدد انجام نشد.")),
  });

  useEffect(() => {
    if (intentStartedRef.current) return;
    if (searchParams.get("intent") !== "start-self-assessment") return;
    if (!isEvaluatee || !canPostAi || !goalsAgreed) {
      setSearchParams((current) => {
        const next = new URLSearchParams(current);
        next.delete("intent");
        return next;
      }, { replace: true });
      return;
    }
    if (sessionStorage.getItem(selfAssessmentIntentStorageKey(assignmentId))) {
      setSearchParams((current) => {
        const next = new URLSearchParams(current);
        next.delete("intent");
        return next;
      }, { replace: true });
      intentStartedRef.current = true;
      return;
    }
    if (startFormMutation.isPending) return;
    intentStartedRef.current = true;
    const note = sessionStorage.getItem(
      selfAssessmentFormNoteStorageKey(assignmentId),
    );
    if (note) {
      sessionStorage.removeItem(selfAssessmentFormNoteStorageKey(assignmentId));
    }
    startFormMutation.mutate(
      buildSelfAssessmentFormRequestMessage(note?.trim() || undefined),
    );
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.delete("intent");
      return next;
    }, { replace: true });
  // eslint-disable-next-line react-hooks/exhaustive-deps -- run once when landing with intent
  }, [
    assignmentId,
    canPostAi,
    goalsAgreed,
    isEvaluatee,
    searchParams.get("intent"),
  ]);

  if (!isEvaluatee && !isEvaluator) {
    return null;
  }

  if (!initialPhaseOpen && !goalsAgreed && !allowClosedHistory) {
    return null;
  }

  if (goalsAgreementLoading || assessmentQuery.isLoading) {
    return (
      <section className="mt-6 flex items-center gap-2 rounded-2xl border border-border bg-surface p-6 text-sm text-text-secondary">
        <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
        در حال بارگذاری گفتگو و خودارزیابی…
      </section>
    );
  }

  if (!goalsAgreed) {
    return (
      <section className="mt-6 rounded-2xl border border-warning/30 bg-warning/5 p-4 text-sm leading-6 text-text-secondary">
        {allowClosedHistory
          ? "این ارزیابی بدون توافق نهایی اهداف بسته شده است؛ خودارزیابی یا گفتگوی دستیار برای این تخصیص شروع نشده یا کامل نشده است."
          : "پیش از شروع خودارزیابی یا گفت‌وگو با دستیار، هر دو طرف باید اهداف عملکردی را تأیید کنند تا اهداف قفل شوند."}
      </section>
    );
  }

  const isOverdue =
    Boolean(closesAt) &&
    !Number.isNaN(new Date(closesAt as string).getTime()) &&
    new Date(closesAt as string).getTime() < currentTime;

  const hasPersistedForm =
    Boolean(assessment?.id) &&
    assessment?.displayStatus !== "NOT_STARTED" &&
    (assessment?.formSchema?.questions?.length ?? 0) > 0;

  const showFormPanel = hasPersistedForm;

  const showAiFormFailureBanner =
    isEvaluatee &&
    assessment?.displayStatus === "NOT_STARTED" &&
    assessment?.lastFormGeneration?.status === "FAILED" &&
    assessment.lastFormGeneration.category === "AI_PROVIDER";

  const showStartSelfAssessment =
    isEvaluatee &&
    canPostAi &&
    assessment?.displayStatus === "NOT_STARTED" &&
    !startFormMutation.isPending;

  return (
    <section className="mt-6 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-primary">فاز آغاز دوره</p>
          <h2 className="mt-1 font-bold text-text-primary">
            خودارزیابی و گفت‌وگو با دستیار
          </h2>
          <p className="mt-1 text-xs leading-5 text-text-secondary">
            با «باز کردن دستیار هوشمند» وارد محیط تمام‌صفحه شوید؛ فرم خودارزیابی
            هم در چت و هم در پیش‌نمایش زیر قابل مشاهده است.
          </p>
        </div>
        {closesAt ? (
          <div
            className={`rounded-xl px-3 py-2 text-xs ${
              isOverdue
                ? "bg-danger/10 font-bold text-danger"
                : "bg-background text-text-secondary"
            }`}
          >
            مهلت فاز: {formatEvaluationAiMessageTime(closesAt as string)}
            {isOverdue ? " — موعد گذشته است" : ""}
          </div>
        ) : null}
      </div>

      {showStartSelfAssessment ? (
        <p className="mt-4 text-xs leading-6 text-text-secondary">
          برای تولید فرم خودارزیابی، دستیار را باز کنید و «ایجاد فرم
          خودارزیابی» را بزنید یا در چت درخواست بدهید.
        </p>
      ) : null}

      {showAiFormFailureBanner && assessment?.lastFormGeneration ? (
        <div
          className="mt-4 rounded-xl border border-warning/40 bg-warning/5 px-3 py-3 text-xs leading-6 text-text-secondary"
          role="status"
        >
          <p className="font-semibold text-text-primary">
            آخرین تلاش برای ساخت فرم به‌خاطر سرویس هوش مصنوعی ناموفق بود
          </p>
          <p className="mt-1">
            گفتگو و داده‌های شما سالم است؛ این خطا از اپلیکیشن شما نیست. دوباره
            «ایجاد فرم خودارزیابی» را بزنید یا از چت «تلاش دوباره» استفاده
            کنید.
          </p>
          {assessment.lastFormGeneration.aiRunId ? (
            <p className="mt-2 text-[11px] text-text-secondary">
              شناسه پیگیری:{" "}
              <span className="font-mono">
                {formatAiRunSupportId(assessment.lastFormGeneration.aiRunId)}
              </span>
            </p>
          ) : null}
        </div>
      ) : null}

      {assessmentQuery.isError ? (
        <p className="mt-4 rounded-xl border border-danger/30 bg-danger/5 px-3 py-2 text-xs text-danger">
          {getEvaluationErrorMessage(
            assessmentQuery.error,
            "بارگذاری فرم خودارزیابی انجام نشد.",
          )}
          <button
            type="button"
            className="mr-2 font-semibold underline"
            onClick={() => void assessmentQuery.refetch()}
          >
            تلاش دوباره
          </button>
        </p>
      ) : null}

      {showFormPanel && assessment?.formSchema?.questions?.length ? (
        <div className="mt-4">
          <EvaluationFormStructurePreview
            title={assessment.formSchema.title}
            description={undefined}
            questions={assessment.formSchema.questions}
            className="mb-3"
          />
        </div>
      ) : null}

      {showFormPanel && assessment ? (
        <div className="mt-4 rounded-xl border border-primary/25 bg-surface/90 p-2 sm:p-3">
          <SelfAssessmentFormArtifact
            assessment={assessment}
            isEvaluator={isEvaluator}
            canEditForm={Boolean(canEditForm)}
            responses={responses}
            onResponseChange={(questionId, value) =>
              setResponses((current) => ({ ...current, [questionId]: value }))
            }
            onSubmit={() => submitMutation.mutate(responses)}
            isSubmitting={submitMutation.isPending}
            initiallyExpanded
          />
        </div>
      ) : null}

      {assessment &&
      assessment.displayStatus !== "NOT_STARTED" &&
      !showFormPanel ? (
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-warning/30 bg-warning/5 px-3 py-2 text-xs text-text-secondary">
          <span>فرم خودارزیابی در سرور ثبت شده اما بارگذاری آن کامل نشد.</span>
          <button
            type="button"
            className="font-semibold text-primary underline"
            onClick={() => void assessmentQuery.refetch()}
          >
            بارگذاری مجدد
          </button>
        </div>
      ) : null}

      {assessment && assessment.displayStatus !== "NOT_STARTED" ? (
        <div className="mt-3">
          <SelfAssessmentAnalysisArtifact
            assessment={assessment}
            onRetry={() => retryAnalysisMutation.mutate()}
            isRetrying={retryAnalysisMutation.isPending}
          />
        </div>
      ) : null}

      <div className="mt-5">
        {!initialPhaseOpen && !canPostAi ? (
          <p className="mb-3 rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-xs leading-5 text-danger">
            مهلت مرحله اولیه به پایان رسیده است؛ ارسال پیام جدید ممکن نیست.
          </p>
        ) : null}
        <EvaluationAiChatFullscreenHost
          title="دستیار هوشمند"
          workspaceTitle="خودارزیابی و گفت‌وگو با دستیار"
          description="ارزیاب و ارزیابی‌شونده در یک نخ مشترک گفتگو می‌کنند؛ تاریخچه با بستن و باز کردن حفظ می‌شود."
          isProcessing={startFormMutation.isPending}
        >
          <EvaluationAssignmentSharedAiChat
            companyId={companyId}
            assignmentId={assignmentId}
            canPost={canPostAi}
            posterRole={posterRole}
            posterName={posterName}
            composerDisabledReason={
              composerDisabledReason ??
              (!initialPhaseOpen
                ? "مهلت مرحله اولیه به پایان رسیده است؛ می‌توانید تاریخچه را مرور کنید."
                : undefined)
            }
            className="min-h-0 flex-1"
            layoutVariant="fullscreen"
            formBuilder={
              isEvaluatee &&
              !isEvaluator &&
              canPostAi &&
              !hasPersistedForm
                ? {
                    enabled: true,
                    directAction: true,
                    buttonLabel: EVALUATION_SELF_ASSESSMENT_FORM_BUTTON_LABEL,
                    isGenerating: startFormMutation.isPending,
                    onGenerate: () => {
                      startFormMutation.mutate(
                        buildSelfAssessmentFormRequestMessage(),
                      );
                    },
                  }
                : undefined
            }
          />
        </EvaluationAiChatFullscreenHost>
      </div>
    </section>
  );
}