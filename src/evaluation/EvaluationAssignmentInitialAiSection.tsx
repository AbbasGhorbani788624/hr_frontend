import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useLocation, useSearchParams } from "react-router";
import { toast } from "sonner";
import {
  postEvaluationAssignmentAiMessage,
  retryEvaluationSelfAssessmentAnalysis,
  submitEvaluationSelfAssessment,
  patchEvaluationSelfAssessmentResponses,
  type EvaluationGoal,
  type EvaluationSelfAssessment,
} from "./api";
import { EvaluationAiChatFullscreenHost } from "../components/ai/EvaluationAiChatFullscreenHost";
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
  invalidateParticipationAfterAssignmentProgress,
  participationWorkbenchQueryKey,
} from "./evaluationParticipationQueryKeys";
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
import {
  isSelfAssessmentAnalysisReadyForGoalChat,
  listLockedGoalsForChat,
  selfAssessmentGoalChatBlockedReason,
  SELF_ASSESSMENT_SUPPLEMENTARY_NOTE_QUESTION_ID,
} from "./evaluationGoalContextChat";
import { SELF_ASSESSMENT_CHAT_HASH } from "../components/evaluation/SelfAssessmentHubCard";
import {
  EvaluationAssignmentWorkspaceProgress,
  type WorkspaceProgressStep,
} from "../components/evaluation/EvaluationAssignmentWorkspaceProgress";
import { useEvaluationAiMessages } from "./hooks/useEvaluationAiMessages";
import { AssignmentEvaluateeSelfAssessmentAnalysisPanel } from "../components/evaluation/assignment/AssignmentEvaluateeSelfAssessmentAnalysisPanel";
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
  evaluateeDisplayName?: string | null;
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
  evaluateeDisplayName = null,
}: Props) {
  const queryClient = useQueryClient();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [requestChatOpen, setRequestChatOpen] = useState(false);
  const [selfAssessmentUiStarted, setSelfAssessmentUiStarted] = useState(false);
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
        setSelfAssessmentUiStarted(true);
        toast.success("اهداف خودارزیابی آماده شد.");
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
    onSuccess: async (data) => {
      patchEvaluationSelfAssessmentCache(
        queryClient,
        companyId,
        assignmentId,
        data,
      );
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: evaluationAiMessagesKey(companyId, assignmentId),
        }),
        queryClient.refetchQueries({
          queryKey: evaluationAiMessagesKey(companyId, assignmentId),
        }),
        invalidateParticipationAfterAssignmentProgress(
          queryClient,
          companyId,
          assignmentId,
          "selfAssessment",
        ),
      ]);
    },
    onError: (error) =>
      toast.error(getEvaluationErrorMessage(error, "تحلیل مجدد انجام نشد.")),
  });

  const [formResponses, setFormResponses] = useState<Record<string, unknown>>(
    {},
  );

  useEffect(() => {
    if (assessment?.responses) {
      setFormResponses(assessment.responses);
    }
  }, [assessment?.id, assessment?.responses]);

  const submitSelfAssessmentMutation = useMutation({
    mutationFn: () =>
      submitEvaluationSelfAssessment(companyId, assignmentId, formResponses),
    onSuccess: async (data) => {
      patchEvaluationSelfAssessmentCache(
        queryClient,
        companyId,
        assignmentId,
        data,
      );
      toast.success("خودارزیابی ارسال شد؛ تحلیل دستیار در گفتگو نمایش داده می‌شود.");
      setSelfAssessmentUiStarted(false);
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: evaluationSelfAssessmentKey(companyId, assignmentId),
        }),
        queryClient.invalidateQueries({
          queryKey: evaluationAiMessagesKey(companyId, assignmentId),
        }),
        queryClient.invalidateQueries({
          queryKey: evaluationAiConversationKey(companyId, assignmentId),
        }),
        invalidateParticipationAfterAssignmentProgress(
          queryClient,
          companyId,
          assignmentId,
          "selfAssessment",
        ),
      ]);
    },
    onError: (error) =>
      toast.error(
        getEvaluationErrorMessage(error, "ارسال خودارزیابی انجام نشد."),
      ),
  });

  const patchResponsesMutation = useMutation({
    mutationFn: (responses: Record<string, unknown>) =>
      patchEvaluationSelfAssessmentResponses(
        companyId,
        assignmentId,
        responses,
      ),
    onSuccess: (data) => {
      patchEvaluationSelfAssessmentCache(queryClient, companyId, assignmentId, data);
    },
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

  const initialMessagesQuery = useEvaluationAiMessages(
    companyId,
    assignmentId,
    goalsAgreed,
  );
  const initialChatPreview = useMemo(() => {
    const last = initialMessagesQuery.messages.at(-1);
    if (!last?.content?.trim()) {
      return undefined;
    }
    const text = last.content.trim().replace(/\s+/g, " ");
    return text.length > 120 ? `${text.slice(0, 117)}…` : text;
  }, [initialMessagesQuery.messages]);

  const workspaceProgressSteps = useMemo((): WorkspaceProgressStep[] => {
    const evaluateeSelfAssessmentSubmitted =
      assessment?.displayStatus === "SUBMITTED" ||
      assessment?.displayStatus === "ANALYZED";

    const hasPersistedForm =
      Boolean(assessment?.id) &&
      assessment?.displayStatus !== "NOT_STARTED" &&
      (assessment?.formSchema?.questions?.length ?? 0) > 0;

    const selfAssessmentIncomplete =
      assessment?.displayStatus !== "SUBMITTED" &&
      assessment?.displayStatus !== "ANALYZED";

    const canEditSelfAssessmentForm =
      isEvaluatee &&
      canPostAi &&
      selfAssessmentIncomplete &&
      hasPersistedForm;

    const lockedForBoard = listLockedGoalsForChat(lockedGoals);
    const boardGoals =
      lockedForBoard.length > 0
        ? lockedForBoard
        : goalsAgreed && lockedGoals.length > 0
          ? lockedGoals
          : [];

    const goalCriterionChatReady =
      isSelfAssessmentAnalysisReadyForGoalChat(assessment);

    const showEditableInlineSelfAssessmentInChat =
      isEvaluatee &&
      selfAssessmentUiStarted &&
      hasPersistedForm &&
      canEditSelfAssessmentForm &&
      boardGoals.length > 0;

    const initialGoalChatBlockedReason = isEvaluatee
      ? showEditableInlineSelfAssessmentInChat
        ? "ابتدا خودارزیابی را در همین گفتگو تکمیل و ارسال کنید؛ سپس گفتگوی معیارمحور فعال می‌شود."
        : selfAssessmentGoalChatBlockedReason(assessment)
      : undefined;

    const initialCriterionChatEnabled = isEvaluator
      ? canPostAi && initialPhaseOpen && boardGoals.length > 0
      : goalCriterionChatReady &&
        !showEditableInlineSelfAssessmentInChat &&
        boardGoals.length > 0;

    const agreementStep: WorkspaceProgressStep = {
      id: "goals-agreement",
      label: "توافق اهداف",
      state: goalsAgreed ? "done" : "current",
      hint: goalsAgreed
        ? undefined
        : "تا تکمیل توافق سه‌طرفه، خودارزیابی و چت معیار فعال نمی‌شود.",
    };

    let selfState: WorkspaceProgressStep["state"] = "upcoming";
    let selfHint: string | undefined;
    if (goalsAgreed) {
      if (evaluateeSelfAssessmentSubmitted) {
        selfState = "done";
      } else if (isEvaluatee) {
        selfState = "current";
        selfHint =
          "خودارزیابی را داخل گفتگوی تمام‌صفحه تکمیل و ارسال کنید.";
      } else if (isEvaluator) {
        selfState = "current";
        selfHint = "منتظر تکمیل خودارزیابی توسط ارزیابی‌شونده.";
      } else {
        selfState = "current";
      }
    }
    const selfStep: WorkspaceProgressStep = {
      id: "self-assessment",
      label: isEvaluator ? "خودارزیابی ارزیابی‌شونده" : "خودارزیابی",
      state: selfState,
      hint: selfHint,
    };

    let chatState: WorkspaceProgressStep["state"] = "upcoming";
    let chatHint: string | undefined;
    if (goalsAgreed) {
      if (initialCriterionChatEnabled) {
        chatState = "current";
        chatHint =
          "هدف را از پنل کناری انتخاب کنید و در محیط تمام‌صفحه با دستیار گفتگو کنید.";
      } else if (evaluateeSelfAssessmentSubmitted && isEvaluator) {
        chatState = "current";
      } else if (initialGoalChatBlockedReason) {
        chatState = "upcoming";
        chatHint = initialGoalChatBlockedReason;
      }
    }
    const chatStep: WorkspaceProgressStep = {
      id: "criterion-chat",
      label: "گفتگوی معیارها",
      state: chatState,
      hint: chatHint,
    };

    return [agreementStep, selfStep, chatStep];
  }, [
    assessment,
    canPostAi,
    goalsAgreed,
    initialPhaseOpen,
    isEvaluatee,
    isEvaluator,
    lockedGoals,
    selfAssessmentUiStarted,
  ]);

  const initialLauncherDescription =
    "با «ورود به گفتگو» محیط تمام‌صفحه باز می‌شود؛ خودارزیابی و گفتگوی معیارمحور همان‌جا انجام می‌شود.";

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

  const canEditSelfAssessmentForm =
    isEvaluatee && canPostAi && selfAssessmentIncomplete && hasPersistedForm;

  const lockedForBoard = listLockedGoalsForChat(lockedGoals);
  const boardGoals =
    lockedForBoard.length > 0
      ? lockedForBoard
      : goalsAgreed && lockedGoals.length > 0
        ? lockedGoals
        : [];

  const goalCriterionChatReady =
    isSelfAssessmentAnalysisReadyForGoalChat(assessment);

  const evaluateeSelfAssessmentSubmitted =
    assessment?.displayStatus === "SUBMITTED" ||
    assessment?.displayStatus === "ANALYZED";

  const showEditableInlineSelfAssessmentInChat =
    isEvaluatee &&
    selfAssessmentUiStarted &&
    hasPersistedForm &&
    canEditSelfAssessmentForm &&
    boardGoals.length > 0;

  const showReadonlyInlineSelfAssessmentInChat =
    boardGoals.length > 0 &&
    hasPersistedForm &&
    evaluateeSelfAssessmentSubmitted;

  const showInlineSelfAssessmentInChat =
    showEditableInlineSelfAssessmentInChat ||
    showReadonlyInlineSelfAssessmentInChat;

  const showSelfAssessmentStartInChat =
    isEvaluatee &&
    canPostAi &&
    selfAssessmentIncomplete &&
    boardGoals.length > 0 &&
    !showInlineSelfAssessmentInChat;

  const trackSelfAssessmentFlowInChat =
    isEvaluatee &&
    boardGoals.length > 0 &&
    (showSelfAssessmentStartInChat ||
      showInlineSelfAssessmentInChat ||
      selfAssessmentIncomplete ||
      evaluateeSelfAssessmentSubmitted ||
      Boolean(assessment?.analysisPending) ||
      Boolean(assessment?.analysisChatPending) ||
      Boolean(assessment?.analysisError) ||
      Boolean(assessment?.analysisChatPostError));

  const showEvaluatorSelfAssessmentInChat =
    isEvaluator && goalsAgreed && boardGoals.length > 0;

  const initialGoalChatBlockedReason = isEvaluatee
    ? showEditableInlineSelfAssessmentInChat
      ? "ابتدا خودارزیابی را در همین گفتگو تکمیل و ارسال کنید؛ سپس گفتگوی معیارمحور فعال می‌شود."
      : selfAssessmentGoalChatBlockedReason(assessment)
    : undefined;
  const initialCriterionChatEnabled = isEvaluator
    ? canPostAi && initialPhaseOpen && boardGoals.length > 0
    : goalCriterionChatReady &&
      !showEditableInlineSelfAssessmentInChat &&
      boardGoals.length > 0;
  const initialGoalAnchoredChat =
    goalsAgreed && boardGoals.length > 0
      ? {
          goals: boardGoals,
          showCriteriaBoard: true,
          criterionChatEnabled: initialCriterionChatEnabled,
          goalChatBlockedReason: initialGoalChatBlockedReason,
          selfAssessmentResponses: isEvaluatee
            ? formResponses
            : (assessment?.responses ?? {}),
        }
      : undefined;

  const selfAssessmentAuthorName =
    posterName ?? evaluateeDisplayName ?? null;
  const selfAssessmentMessageTimestamp =
    assessment?.submittedAt ?? assessment?.updatedAt ?? null;

  const handleStartSelfAssessmentInChat = () => {
    if (hasPersistedForm) {
      setSelfAssessmentUiStarted(true);
      return;
    }
    startFormMutation.mutate(buildSelfAssessmentFormRequestMessage());
  };

  const patchFormResponses = (next: Record<string, unknown>) => {
    setFormResponses(next);
    if (canEditSelfAssessmentForm) {
      patchResponsesMutation.mutate(next);
    }
  };

  return (
    <section
      id="self-assessment-chat"
      className="mt-6 scroll-mt-24 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5"
    >
      <h2 className="font-bold text-text-primary">گفتگو، خودارزیابی و معیارها</h2>
      <p className="mt-1 text-xs leading-5 text-text-secondary">
        چت آزاد نیست: پس از توافق اهداف، ارزیابی‌شونده خودارزیابی را در همین
        گفتگو انجام می‌دهد؛ ارزیاب و ارزیابی‌شونده (پس از تحلیل خودارزیابی)
        با انتخاب هدف و معیار با دستیار گفتگو می‌کنند.
      </p>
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

      <EvaluationAssignmentWorkspaceProgress
        className="mt-4"
        steps={workspaceProgressSteps}
      />

      {isEvaluatee ? (
        <AssignmentEvaluateeSelfAssessmentAnalysisPanel
          assessment={assessment}
          onRetryAnalysis={
            assessment?.analysisError
              ? () => retryAnalysisMutation.mutate()
              : undefined
          }
          isRetryingAnalysis={retryAnalysisMutation.isPending}
        />
      ) : null}

      <div className="mt-5">
        {!initialPhaseOpen &&
        !canPostAi &&
        !initialPhaseExpiredArchive ? (
          <p className="mb-3 rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-xs leading-5 text-danger">
            مهلت مرحله اولیه به پایان رسیده است؛ ارسال پیام جدید ممکن نیست.
          </p>
        ) : null}
        <EvaluationAiChatFullscreenHost
          title="دستیار هوشمند"
          workspaceTitle="گفتگو، خودارزیابی و معیارها"
          description="پس از توافق اهداف، خودارزیابی و گفتگوی معیارمحور در این فضا انجام می‌شود."
          isProcessing={startFormMutation.isPending}
          requestOpen={requestChatOpen}
          launcherLabel="ورود به گفتگو"
          launcherDescription={initialLauncherDescription}
          messagePreview={initialChatPreview}
        >
          <EvaluationAssignmentSharedAiChat
            companyId={companyId}
            assignmentId={assignmentId}
            canPost={canPostAi}
            posterRole={posterRole}
            posterName={posterName}
            suppressSelfAssessmentAiForm={
              isEvaluator || (isEvaluatee && boardGoals.length > 0)
            }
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
              participationWorkbenchQueryKey(companyId),
            ]}
            goalAnchoredChat={initialGoalAnchoredChat}
            selfAssessmentChat={
              trackSelfAssessmentFlowInChat
                ? {
                    audience: "evaluatee" as const,
                    goals: boardGoals,
                    showStartCta: showSelfAssessmentStartInChat,
                    showInlineForm: showInlineSelfAssessmentInChat,
                    onStart: handleStartSelfAssessmentInChat,
                    isStarting: startFormMutation.isPending,
                    startHint:
                      "پس از شروع، اهداف عملکردی و گزینه‌های ارزیابی در همین گفتگو نمایش داده می‌شوند.",
                    analysisPending: Boolean(assessment?.analysisPending),
                    analysisChatPending: Boolean(assessment?.analysisChatPending),
                    analysisError: assessment?.analysisError ?? null,
                    analysisChatPostError:
                      assessment?.analysisChatPostError ?? null,
                    onRetryAnalysis: () => retryAnalysisMutation.mutate(),
                    isRetryingAnalysis: retryAnalysisMutation.isPending,
                    authorName: selfAssessmentAuthorName,
                    submittedAt: selfAssessmentMessageTimestamp,
                    fill: {
                      responses: formResponses,
                      canEdit: canEditSelfAssessmentForm,
                      onRateGoal: (goalId, levelScore) => {
                        patchFormResponses({
                          ...formResponses,
                          [goalId]: levelScore,
                        });
                      },
                      onSupplementaryNoteChange: (value) => {
                        patchFormResponses({
                          ...formResponses,
                          [SELF_ASSESSMENT_SUPPLEMENTARY_NOTE_QUESTION_ID]:
                            value,
                        });
                      },
                      onSubmit: () => submitSelfAssessmentMutation.mutate(),
                      isSubmitting: submitSelfAssessmentMutation.isPending,
                    },
                  }
                : showEvaluatorSelfAssessmentInChat
                  ? {
                      audience: "evaluator" as const,
                      goals: boardGoals,
                      showStartCta: false,
                      showInlineForm: showReadonlyInlineSelfAssessmentInChat,
                      onStart: () => {},
                      isStarting: false,
                      fill: {
                        responses: assessment?.responses ?? {},
                        canEdit: false,
                        onRateGoal: () => {},
                        onSupplementaryNoteChange: () => {},
                        onSubmit: () => {},
                        isSubmitting: false,
                      },
                      evaluateeSubmitted: evaluateeSelfAssessmentSubmitted,
                      authorName: evaluateeDisplayName,
                      submittedAt: selfAssessmentMessageTimestamp,
                    }
                  : undefined
            }
          />
        </EvaluationAiChatFullscreenHost>
      </div>
    </section>
  );
}