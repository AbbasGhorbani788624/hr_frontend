import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { useLocation, useSearchParams } from "react-router";
import { toast } from "sonner";
import { SelfAssessmentAnalysisArtifact } from "../components/evaluation/SelfAssessmentAnalysisArtifact";
import {
  postEvaluationAssignmentAiMessage,
  retryEvaluationSelfAssessmentAnalysis,
  type EvaluationGoal,
  type EvaluationSelfAssessment,
} from "./api";
import { EvaluationAiChatFullscreenHost } from "../components/ai/EvaluationAiChatFullscreenHost";
import { EvaluationFormStructurePreview } from "../components/ai/EvaluationFormStructurePreview";
import { EvaluationAssignmentSharedAiChat } from "./EvaluationAssignmentSharedAiChat";
import {
  buildSelfAssessmentFormRequestMessage,
  evaluationAiConversationKey,
  evaluationAiMessagesKey,
} from "./evaluationAiChatKeys";
import {
  ASSIGNMENT_AI_OUTCOMES,
  formatAiRunSupportId,
  isSelfAssessmentAiProviderFailure,
} from "./evaluationAssignmentAiOutcome";
import { getEvaluationErrorMessage } from "./evaluationErrorCopy";
import {
  TRI_PARTY_GOALS_GATE_CLOSED_MESSAGE,
  TRI_PARTY_GOALS_GATE_EXPIRED_MESSAGE,
  TRI_PARTY_GOALS_GATE_MESSAGE,
} from "./evaluationGoalAgreementDisplay";
import {
  patchEvaluationSelfAssessmentCache,
  useEvaluationSelfAssessment,
} from "./hooks/useEvaluationSelfAssessment";
import { formatEvaluationAiMessageTime } from "./evaluationAiChatFormat";
import { evaluationSelfAssessmentKey } from "./evaluationAiChatKeys";
import { EVALUATION_SELF_ASSESSMENT_FORM_BUTTON_LABEL } from "./evaluationFormBuilderLabels";
import { SELF_ASSESSMENT_CHAT_HASH } from "../components/evaluation/SelfAssessmentHubCard";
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
  /** INITIAL phase past deadline while assignment is still active. */
  initialPhaseExpiredArchive?: boolean;
  lockedGoals?: EvaluationGoal[];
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
  initialPhaseExpiredArchive = false,
  lockedGoals = [],
}: Props) {
  const queryClient = useQueryClient();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [requestChatOpen, setRequestChatOpen] = useState(false);
  const [currentTime] = useState(() => Date.now());

  const assessmentQuery = useEvaluationSelfAssessment(
    companyId,
    assignmentId,
    goalsAgreed,
  );
  const assessment = assessmentQuery.data;

  const canPostAi = initialPhaseOpen && Boolean(posterRole);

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
        queryClient.invalidateQueries({
          queryKey: evaluationAiMessagesKey(companyId, assignmentId),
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
    const intent = searchParams.get("intent");
    if (
      intent === "open-self-assessment-chat" ||
      intent === "start-self-assessment"
    ) {
      setRequestChatOpen(true);
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);
          next.delete("intent");
          return next;
        },
        { replace: true },
      );
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    if (location.hash !== `#${SELF_ASSESSMENT_CHAT_HASH}`) {
      return;
    }
    setRequestChatOpen(true);
    requestAnimationFrame(() => {
      document
        .getElementById(SELF_ASSESSMENT_CHAT_HASH)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }, [location.hash]);

  if (!isEvaluatee && !isEvaluator) {
    return null;
  }

  if (
    !initialPhaseOpen &&
    !goalsAgreed &&
    !allowClosedHistory &&
    !initialPhaseExpiredArchive
  ) {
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
    const archiveMessage = initialPhaseExpiredArchive
      ? TRI_PARTY_GOALS_GATE_EXPIRED_MESSAGE
      : TRI_PARTY_GOALS_GATE_CLOSED_MESSAGE;
    return (
      <section className="mt-6 rounded-2xl border border-warning/30 bg-warning/5 p-4 text-sm leading-6 text-text-secondary">
        {allowClosedHistory || initialPhaseExpiredArchive
          ? archiveMessage
          : TRI_PARTY_GOALS_GATE_MESSAGE}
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

  const showAiFormFailureBanner =
    isEvaluatee &&
    assessment?.displayStatus === "NOT_STARTED" &&
    assessment?.lastFormGeneration?.status === "FAILED" &&
    assessment.lastFormGeneration.category === "AI_PROVIDER";

  const selfAssessmentIncomplete =
    assessment?.displayStatus !== "SUBMITTED" &&
    assessment?.displayStatus !== "ANALYZED";

  return (
    <section
      id="self-assessment-chat"
      className="mt-6 scroll-mt-24 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5"
    >
      <h2 className="font-bold text-text-primary">خودارزیابی</h2>
      {closesAt ? (
        <p
          className={`mt-2 text-xs ${
            isOverdue ? "font-semibold text-danger" : "text-text-secondary"
          }`}
        >
          مهلت فاز: {formatEvaluationAiMessageTime(closesAt as string)}
          {isOverdue ? " — موعد گذشته" : ""}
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
            «خودارزیابی» را بزنید یا از چت «تلاش دوباره» استفاده کنید.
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

      {isEvaluator && hasPersistedForm && assessment?.formSchema?.questions?.length ? (
        <div className="mt-4">
          <EvaluationFormStructurePreview
            title={assessment.formSchema.title}
            description="پیش‌نمایش ساختار فرم؛ تکمیل فقط در چت توسط ارزیابی‌شونده."
            questions={assessment.formSchema.questions}
            className="mb-3"
          />
        </div>
      ) : null}

      {assessment?.analysisError ? (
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
          workspaceTitle="خودارزیابی"
          description="گفتگو با دستیار"
          isProcessing={startFormMutation.isPending}
          requestOpen={requestChatOpen}
          launcherLabel="ورود به گفتگو"
          launcherDescription=""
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
            extraInvalidateQueryKeys={[
              evaluationSelfAssessmentKey(companyId, assignmentId),
              ["evaluation", companyId, "participation-workbench"],
            ]}
            goalAnchoredChat={
              goalsAgreed && lockedGoals.length > 0
                ? { goals: lockedGoals }
                : undefined
            }
            formBuilder={
              isEvaluatee &&
              canPostAi &&
              selfAssessmentIncomplete &&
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