import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import type { FormSubmission } from "@/core/forms/types";
import { AiChatFormBuilderPanel } from "../components/ai/AiChatFormBuilderPanel";
import { EvaluationAiMessageComposer } from "../components/evaluation/EvaluationAiMessageComposer";
import {
  EvaluationAiMessageTimeline,
  type EvaluationChatTimelineInlineInsert,
} from "../components/evaluation/EvaluationAiMessageTimeline";
import {
  getEvaluationAssignmentAiConversation,
  postEvaluationAssignmentAiMessage,
  syncEvaluationFinalAnalysisChat,
  type EvaluationAssignmentAiMessage,
  type EvaluationGoal,
} from "./api";
import { EvaluationCriteriaChatWorkspace } from "../components/evaluation/EvaluationCriteriaChatWorkspace";
import { EvaluationFinalEvaluationTimelineBlock } from "../components/evaluation/EvaluationFinalEvaluationTimelineBlock";
import { EvaluationSelfAssessmentTimelineBlock } from "../components/evaluation/EvaluationSelfAssessmentTimelineBlock";
import { EvaluationTemplateFinalFormTimelineBlock } from "../components/evaluation/EvaluationTemplateFinalFormTimelineBlock";
import type { EvaluationFinalForm } from "./api";
import { Button } from "../components/ui/Button";
import { invalidateParticipationAfterAssignmentProgress } from "./evaluationParticipationQueryKeys";
import {
  buildSelfAssessmentFormRequestMessage,
  evaluationAiConversationKey,
  evaluationAiMessagesKey,
  evaluationSelfAssessmentKey,
  isSelfAssessmentFormRequestMessage,
} from "./evaluationAiChatKeys";
import {
  isFinalEvaluationAnalysisAiMessage,
  isFinalEvaluationAnalysisFailureMessage,
  isFinalEvaluationAnalysisSuccessMessage,
} from "./evaluationFinalEvaluationTimeline";
import { useEvaluationAiMessages } from "./hooks/useEvaluationAiMessages";
import { useEvaluationSelfAssessment } from "./hooks/useEvaluationSelfAssessment";
import { getApiErrorMessage } from "../lib/api";
import { resolveAssignmentAiComposerAccess } from "./evaluationAssignmentAiComposerGate";
import type { AssignmentAiPosterRole } from "./evaluationAssignmentAiFormOwnership";
import {
  EVALUATION_SELF_ASSESSMENT_FORM_BUTTON_LABEL,
  EVALUATION_START_SELF_ASSESSMENT_CHAT_LABEL,
} from "./evaluationFormBuilderLabels";

export {
  buildSelfAssessmentFormRequestMessage,
  SELF_ASSESSMENT_FORM_REQUEST_PREFIX,
} from "./evaluationAiChatKeys";

type Props = {
  companyId: string;
  assignmentId: string;
  canPost: boolean;
  posterRole: AssignmentAiPosterRole | null;
  posterName?: string | null;
  composerDisabledReason?: string;
  className?: string;
  autoSyncAllPages?: boolean;
  layoutVariant?: "default" | "immersive" | "fullscreen";
  betweenTimelineAndComposer?: ReactNode;
  extraInvalidateQueryKeys?: readonly (readonly unknown[])[];
  /** فرم خودارزیابی داخل پیام AI پنهان — تکمیل از کارت معیارها */
  suppressSelfAssessmentAiForm?: boolean;
  /** فرم wire ارزیابی نهایی در پیام AI پنهان — تکمیل inline */
  suppressFinalEvaluationAiForm?: boolean;
  /** پایان دوره: چت متنی آزاد در کنار فرم هدف‌محور (بدون قفل composer) */
  freeTextChat?: boolean;
  assignmentPhaseBoundaries?: import("./evaluationAssignmentPhaseTimeline").PhaseBoundary[];
  /** فرم نهایی از قالب دوره (روش‌های غیر TOP_DOWN) */
  templateFinalFormChat?: {
    formTitle: string;
    questions: NonNullable<EvaluationFinalForm["formSchema"]>["questions"];
    showInlineForm: boolean;
    submitted: boolean;
    authorName?: string | null;
    submittedAt?: string | null;
    fill: {
      responses: Record<string, unknown>;
      canEdit: boolean;
      onResponseChange: (questionId: string, value: unknown) => void;
      onSubmit: () => void;
      isSubmitting: boolean;
    };
  };
  finalEvaluationChat?: {
    goals: EvaluationGoal[];
    showInlineForm: boolean;
    showCta: boolean;
    authorName?: string | null;
    submittedAt?: string | null;
    evaluateeSubmitted?: boolean;
    fill: {
      responses: Record<string, unknown>;
      canEdit: boolean;
      onRateGoal: (goalId: string, levelScore: number) => void;
      onSupplementaryNoteChange: (value: string) => void;
      onSubmit: () => void;
      isSubmitting: boolean;
    };
  };
  formBuilder?: {
    enabled: boolean;
    /** بدون پنل توضیحات جدا؛ دکمه مستقیم درخواست را می‌فرستد (متن گفتگو در سرور) */
    directAction?: boolean;
    /** متن دکمه در خالی و کنار composer */
    buttonLabel?: string;
    /** راهنمای زیر ماسکوت وقتی چت خالی است */
    emptyStateHint?: string;
    title?: string;
    description?: string;
    placeholder?: string;
    generateLabel?: string;
    onGenerate: (prompt?: string) => void;
    isGenerating: boolean;
  };
  /** آغاز دوره / حین دوره: چت فقط با انتخاب هدف و معیار */
  goalAnchoredChat?: {
    goals: EvaluationGoal[];
    /** نمایش کارت‌های اهداف / معیارها (بدون الزام گفتگوی معیارمحور) */
    showCriteriaBoard?: boolean;
    /** انتخاب معیار و ارسال پیام متنیاب — معمولاً پس از تحلیل AI */
    criterionChatEnabled?: boolean;
    goalChatBlockedReason?: string;
    /** تکمیل خودارزیابی با انتخاب سطح روی همان کارت‌های هدف */
    selfAssessmentFill?: {
      responses: Record<string, unknown>;
      canEdit: boolean;
      onRateGoal: (goalId: string, levelScore: number) => void;
      onSupplementaryNoteChange: (value: string) => void;
      onSubmit: () => void;
      isSubmitting: boolean;
    };
    /** نمایش سطح‌های انتخاب‌شده پس از ارسال (فقط‌خواندنی) */
    selfAssessmentResponses?: Record<string, unknown>;
  };
  /** جریان خودارزیابی — تکمیل ارزیابی‌شونده یا مشاهده ارزیاب */
  selfAssessmentChat?: {
    audience?: "evaluatee" | "evaluator";
    goals: EvaluationGoal[];
    showStartCta: boolean;
    showInlineForm: boolean;
    onStart: () => void;
    isStarting: boolean;
    startHint?: string;
    /** پس از ارسال، تا آماده شدن تحلیل در چت */
    analysisPending?: boolean;
    analysisChatPending?: boolean;
    analysisError?: string | null;
    analysisChatPostError?: string | null;
    onRetryAnalysis?: () => void;
    isRetryingAnalysis?: boolean;
    fill: {
      responses: Record<string, unknown>;
      canEdit: boolean;
      onRateGoal: (goalId: string, levelScore: number) => void;
      onSupplementaryNoteChange: (value: string) => void;
      onSubmit: () => void;
      isSubmitting: boolean;
    };
    evaluateeSubmitted?: boolean;
    authorName?: string | null;
    submittedAt?: string | null;
  };
};

export function EvaluationAssignmentSharedAiChat({
  companyId,
  assignmentId,
  canPost,
  posterRole,
  posterName,
  composerDisabledReason,
  className = "",
  autoSyncAllPages = false,
  layoutVariant = "default",
  betweenTimelineAndComposer,
  extraInvalidateQueryKeys = [],
  suppressSelfAssessmentAiForm = false,
  suppressFinalEvaluationAiForm = false,
  freeTextChat = false,
  assignmentPhaseBoundaries = [],
  formBuilder,
  goalAnchoredChat,
  selfAssessmentChat,
  finalEvaluationChat,
  templateFinalFormChat,
}: Props) {
  const queryClient = useQueryClient();
  const [formBuilderOpen, setFormBuilderOpen] = useState(false);
  const [formBuilderPrompt, setFormBuilderPrompt] = useState("");
  const [awaitingAi, setAwaitingAi] = useState(false);
  const [awaitingSelfAssessmentAnalysis, setAwaitingSelfAssessmentAnalysis] =
    useState(false);
  const [providerErrorHumanMessageId, setProviderErrorHumanMessageId] =
    useState<string | null>(null);
  const [optimistic, setOptimistic] = useState<EvaluationAssignmentAiMessage[]>(
    [],
  );
  const [selfAssessmentOptimistic, setSelfAssessmentOptimistic] = useState<
    EvaluationAssignmentAiMessage[]
  >([]);
  const [finalEvaluationOptimistic, setFinalEvaluationOptimistic] = useState<
    EvaluationAssignmentAiMessage[]
  >([]);
  const [pollFinalAnalysisMessages, setPollFinalAnalysisMessages] =
    useState(false);

  const selfAssessmentQuery = useEvaluationSelfAssessment(
    companyId,
    assignmentId,
    Boolean(selfAssessmentChat),
  );
  const selfAssessmentAnalysisPending = Boolean(
    selfAssessmentChat?.analysisPending ??
      selfAssessmentQuery.data?.analysisPending,
  );
  const selfAssessmentAnalysisChatPending = Boolean(
    selfAssessmentChat?.analysisChatPending ??
      selfAssessmentQuery.data?.analysisChatPending,
  );
  const selfAssessmentSubmitting = Boolean(
    selfAssessmentChat?.fill.isSubmitting,
  );

  useQuery({
    queryKey: evaluationAiConversationKey(companyId, assignmentId),
    queryFn: () =>
      getEvaluationAssignmentAiConversation(companyId, assignmentId),
  });

  const messagesQuery = useEvaluationAiMessages(
    companyId,
    assignmentId,
    Boolean(companyId && assignmentId),
    pollFinalAnalysisMessages ? 2500 : false,
  );
  const messages = messagesQuery.messages;

  const hasPersistedFinalAnalysisMessage = useMemo(
    () => messages.some(isFinalEvaluationAnalysisAiMessage),
    [messages],
  );
  const hasPersistedFinalAnalysisSuccessMessage = useMemo(
    () => messages.some(isFinalEvaluationAnalysisSuccessMessage),
    [messages],
  );
  const hasPersistedFinalAnalysisFailureMessage = useMemo(
    () => messages.some(isFinalEvaluationAnalysisFailureMessage),
    [messages],
  );

  const templateFinalSubmitted = Boolean(templateFinalFormChat?.submitted);
  const finalEvaluationSubmitting = Boolean(
    finalEvaluationChat?.fill?.isSubmitting ||
      templateFinalFormChat?.fill?.isSubmitting,
  );
  const finalAnalysisAwaiting = Boolean(
    !finalEvaluationSubmitting &&
      !hasPersistedFinalAnalysisSuccessMessage &&
      !hasPersistedFinalAnalysisFailureMessage &&
      (finalEvaluationChat?.evaluateeSubmitted || templateFinalSubmitted),
  );

  const retryFinalAnalysisMutation = useMutation({
    mutationFn: () =>
      syncEvaluationFinalAnalysisChat(companyId, assignmentId, {
        forceRetry: true,
      }),
    onSuccess: async (outcome) => {
      if (outcome.phase === "delivered") {
        toast.success("تحلیل نهایی آماده و در گفتگو نمایش داده شد.");
      } else if (outcome.phase === "failure_notified") {
        toast.error(
          "تحلیل نهایی دوباره انجام نشد؛ بعداً «تلاش دوباره» را بزنید.",
        );
      }
      await queryClient.invalidateQueries({
        queryKey: evaluationAiMessagesKey(companyId, assignmentId),
      });
      await Promise.all(
        extraInvalidateQueryKeys.map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      );
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "تلاش مجدد تحلیل نهایی انجام نشد."));
    },
  });

  const handleRetryFinalAnalysis = useCallback(
    (_aiMessageId: string) => {
      if (
        retryFinalAnalysisMutation.isPending ||
        finalEvaluationSubmitting ||
        finalAnalysisAwaiting ||
        !companyId ||
        !assignmentId
      ) {
        return;
      }
      setPollFinalAnalysisMessages(true);
      retryFinalAnalysisMutation.mutate();
    },
    [
      assignmentId,
      companyId,
      finalAnalysisAwaiting,
      finalEvaluationSubmitting,
      retryFinalAnalysisMutation,
    ],
  );

  useEffect(() => {
    setPollFinalAnalysisMessages(finalAnalysisAwaiting);
  }, [finalAnalysisAwaiting]);

  useEffect(() => {
    if (!finalAnalysisAwaiting || !companyId || !assignmentId) {
      return;
    }
    let cancelled = false;
    const sync = async () => {
      try {
        const outcome = await syncEvaluationFinalAnalysisChat(
          companyId,
          assignmentId,
        );
        if (!cancelled && outcome.phase === "delivered") {
          await Promise.all([
            queryClient.invalidateQueries({
              queryKey: evaluationAiMessagesKey(companyId, assignmentId),
            }),
            invalidateParticipationAfterAssignmentProgress(
              queryClient,
              companyId,
              assignmentId,
              "result",
            ),
            ...extraInvalidateQueryKeys.map((queryKey) =>
              queryClient.invalidateQueries({ queryKey }),
            ),
          ]);
        } else if (!cancelled && outcome.phase === "failure_notified") {
          await queryClient.invalidateQueries({
            queryKey: evaluationAiMessagesKey(companyId, assignmentId),
          });
        }
      } catch {
        /* تحلیل هنوز در جریان است */
      }
    };
    void sync();
    const timer = window.setInterval(() => void sync(), 8000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [
    finalAnalysisAwaiting,
    companyId,
    assignmentId,
    queryClient,
    extraInvalidateQueryKeys,
  ]);

  useEffect(() => {
    const activeFinalInlineFlow = finalEvaluationChat || templateFinalFormChat;
    if (!activeFinalInlineFlow || !posterRole) {
      setFinalEvaluationOptimistic([]);
      return;
    }
    if (hasPersistedFinalAnalysisMessage) {
      setFinalEvaluationOptimistic([]);
      return;
    }
    if (finalEvaluationSubmitting) {
      setFinalEvaluationOptimistic([
        {
          id: "optimistic-final-evaluation-flow",
          conversationId: "",
          senderRole: posterRole,
          senderUserId: null,
          senderName: posterName ?? null,
          content: "در حال ارسال ارزیابی نهایی…",
          createdAt: new Date().toISOString(),
        },
      ]);
      return;
    }
    if (finalAnalysisAwaiting) {
      setFinalEvaluationOptimistic([
        {
          id: "optimistic-final-evaluation-flow",
          conversationId: "",
          senderRole: posterRole,
          senderUserId: null,
          senderName: posterName ?? null,
          content:
            "ارزیابی نهایی ارسال شد؛ دستیار در حال تهیه تحلیل نهایی است.",
          createdAt: new Date().toISOString(),
        },
      ]);
      return;
    }
    setFinalEvaluationOptimistic([]);
  }, [
    finalAnalysisAwaiting,
    finalEvaluationChat,
    finalEvaluationSubmitting,
    hasPersistedFinalAnalysisMessage,
    posterName,
    posterRole,
    templateFinalFormChat,
  ]);

  const finalEvaluationFlowBusy =
    finalEvaluationSubmitting ||
    finalAnalysisAwaiting ||
    retryFinalAnalysisMutation.isPending;

  const hasPersistedAnalysisMessage = useMemo(
    () =>
      Boolean(selfAssessmentQuery.data?.analysisChatPostedAt) ||
      messages.some(
        (message) =>
          message.senderRole === "AI" &&
          message.content.trimStart().startsWith("تحلیل خودارزیابی"),
      ),
    [messages, selfAssessmentQuery.data?.analysisChatPostedAt],
  );

  const selfAssessmentAudience = selfAssessmentChat?.audience ?? "evaluatee";

  useEffect(() => {
    if (
      !selfAssessmentChat ||
      !posterRole ||
      selfAssessmentAudience === "evaluator"
    ) {
      setSelfAssessmentOptimistic([]);
      return;
    }
    if (hasPersistedAnalysisMessage) {
      setSelfAssessmentOptimistic([]);
      return;
    }
    if (selfAssessmentSubmitting) {
      setSelfAssessmentOptimistic([
        {
          id: "optimistic-self-assessment-flow",
          conversationId: "",
          senderRole: posterRole,
          senderUserId: null,
          senderName: posterName ?? null,
          content: "در حال ارسال خودارزیابی به دستیار هوشمند…",
          createdAt: new Date().toISOString(),
        },
      ]);
      return;
    }
    if (selfAssessmentAnalysisPending) {
      setSelfAssessmentOptimistic([
        {
          id: "optimistic-self-assessment-flow",
          conversationId: "",
          senderRole: posterRole,
          senderUserId: null,
          senderName: posterName ?? null,
          content:
            "خودارزیابی ارسال شد و برای تحلیل به دستیار هوشمند فرستاده شد.",
          createdAt: new Date().toISOString(),
        },
      ]);
      return;
    }
    setSelfAssessmentOptimistic([]);
  }, [
    hasPersistedAnalysisMessage,
    posterName,
    posterRole,
    selfAssessmentAnalysisPending,
    selfAssessmentAudience,
    selfAssessmentChat,
    selfAssessmentSubmitting,
  ]);

  const awaitingAnalysisMessageInChat = Boolean(
    selfAssessmentChat &&
      selfAssessmentAudience === "evaluatee" &&
      !hasPersistedAnalysisMessage &&
      selfAssessmentAnalysisChatPending,
  );
  const selfAssessmentFlowBusy =
    selfAssessmentAudience === "evaluatee" &&
    (selfAssessmentSubmitting ||
      selfAssessmentAnalysisPending ||
      awaitingAnalysisMessageInChat ||
      Boolean(selfAssessmentChat?.isRetryingAnalysis));

  const prevAnalysisPendingRef = useRef(selfAssessmentAnalysisPending);
  const prevChatPendingRef = useRef(selfAssessmentAnalysisChatPending);
  useEffect(() => {
    const wasAnalysisPending = prevAnalysisPendingRef.current;
    const wasChatPending = prevChatPendingRef.current;
    prevAnalysisPendingRef.current = selfAssessmentAnalysisPending;
    prevChatPendingRef.current = selfAssessmentAnalysisChatPending;
    if (
      (wasAnalysisPending && !selfAssessmentAnalysisPending) ||
      (wasChatPending && !selfAssessmentAnalysisChatPending)
    ) {
      void queryClient.invalidateQueries({
        queryKey: evaluationAiMessagesKey(companyId, assignmentId),
      });
      void queryClient.refetchQueries({
        queryKey: evaluationAiMessagesKey(companyId, assignmentId),
      });
    }
  }, [
    assignmentId,
    companyId,
    queryClient,
    selfAssessmentAnalysisChatPending,
    selfAssessmentAnalysisPending,
  ]);

  const analysisWaitStartedAtRef = useRef<number | null>(null);
  const [analysisWaitHint, setAnalysisWaitHint] = useState(false);
  useEffect(() => {
    if (!selfAssessmentAnalysisPending && !selfAssessmentAnalysisChatPending) {
      analysisWaitStartedAtRef.current = null;
      setAnalysisWaitHint(false);
      return;
    }
    if (analysisWaitStartedAtRef.current == null) {
      analysisWaitStartedAtRef.current = Date.now();
    }
    const tick = window.setInterval(() => {
      const started = analysisWaitStartedAtRef.current;
      if (started && Date.now() - started > 3 * 60 * 1000) {
        setAnalysisWaitHint(true);
      }
    }, 15_000);
    return () => window.clearInterval(tick);
  }, [selfAssessmentAnalysisChatPending, selfAssessmentAnalysisPending]);

  const messagesError = messagesQuery.isError;

  const composerAccess = resolveAssignmentAiComposerAccess({ posterRole });
  const effectiveCanPost = canPost && composerAccess.canPost;
  const effectiveDisabledReason =
    composerDisabledReason ?? composerAccess.disabledReason;

  const sendMutation = useMutation({
    mutationFn: (body: {
      content: string;
      goalChatContext?: {
        goalId: string;
        criterionKind: "SUCCESS" | "LEVEL";
        levelScore?: number;
      };
      retryHumanMessageId?: string;
      replyToAiMessageId?: string;
    }) => postEvaluationAssignmentAiMessage(companyId, assignmentId, body),
    onMutate: async (body) => {
      if (!posterRole) return;
      if (body.retryHumanMessageId) {
        setProviderErrorHumanMessageId(null);
        setAwaitingAi(true);
        return;
      }
      if (isSelfAssessmentFormRequestMessage(body.content)) {
        setProviderErrorHumanMessageId(null);
        setAwaitingAi(true);
        setAwaitingSelfAssessmentAnalysis(false);
        return;
      }
      if (body.replyToAiMessageId) {
        setAwaitingSelfAssessmentAnalysis(true);
      } else {
        setAwaitingSelfAssessmentAnalysis(false);
      }
      const tempHuman: EvaluationAssignmentAiMessage = {
        id: `optimistic-${Date.now()}`,
        conversationId: "",
        senderRole: posterRole,
        senderUserId: null,
        senderName: posterName ?? null,
        content: body.replyToAiMessageId
          ? "پاسخ‌های خودارزیابی ارسال شد."
          : body.content,
        createdAt: new Date().toISOString(),
      };
      setOptimistic([tempHuman]);
      setProviderErrorHumanMessageId(null);
      setAwaitingAi(true);
    },
    onSuccess: async (data) => {
      setOptimistic([]);
      setAwaitingAi(false);
      setAwaitingSelfAssessmentAnalysis(false);
      if (data.providerError) {
        setProviderErrorHumanMessageId(data.humanMessage.id);
      } else {
        setProviderErrorHumanMessageId(null);
      }
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: evaluationAiMessagesKey(companyId, assignmentId),
        }),
        queryClient.invalidateQueries({
          queryKey: evaluationSelfAssessmentKey(companyId, assignmentId),
        }),
        queryClient.invalidateQueries({
          queryKey: evaluationAiConversationKey(companyId, assignmentId),
        }),
        ...extraInvalidateQueryKeys.map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      ]);
    },
    onError: (error) => {
      setOptimistic([]);
      setAwaitingAi(false);
      setAwaitingSelfAssessmentAnalysis(false);
      toast.error(getApiErrorMessage(error, "ارسال پیام انجام نشد."));
    },
  });

  const handleSend = useCallback(
    (content: string) => {
      if (sendMutation.isPending) return;
      sendMutation.mutate({ content });
    },
    [sendMutation],
  );

  const handleRetryProviderError = useCallback(
    (humanMessageId: string) => {
      if (sendMutation.isPending || awaitingAi) return;
      const human =
        messages.find((m) => m.id === humanMessageId) ??
        optimistic.find((m) => m.id === humanMessageId);
      let content = human?.content?.trim();
      if (!content) {
        content = buildSelfAssessmentFormRequestMessage();
      }
      if (!content) {
        toast.error("متن پیام برای تلاش دوباره یافت نشد.");
        return;
      }
      sendMutation.mutate({ content, retryHumanMessageId: humanMessageId });
    },
    [awaitingAi, messages, optimistic, sendMutation],
  );

  const loadMore = useCallback(() => {
    if (messagesQuery.hasNextPage && !messagesQuery.isFetchingNextPage) {
      void messagesQuery.fetchNextPage();
    }
  }, [
    messagesQuery.fetchNextPage,
    messagesQuery.hasNextPage,
    messagesQuery.isFetchingNextPage,
  ]);

  const handleFormSubmitReply = useCallback(
    async (
      replyToAiMessageId: string,
      { title, answers }: FormSubmission,
    ) => {
      if (
        !effectiveCanPost ||
        !posterRole ||
        sendMutation.isPending ||
        awaitingAi
      ) {
        return false;
      }
      if (!answers.length || !replyToAiMessageId) {
        return false;
      }
      const answerLines = answers
        .map(
          ({ name, label, value }) =>
            `- ${label} (${name}): ${JSON.stringify(value)}`,
        )
        .join("\n");
      const content = `پاسخ‌های فرم «${title}» را برای ادامهٔ گفت‌وگو در نظر بگیر:\n${answerLines}`;
      sendMutation.mutate({ content, replyToAiMessageId });
      return true;
    },
    [awaitingAi, effectiveCanPost, posterRole, sendMutation],
  );

  const isChatBusy =
    sendMutation.isPending ||
    awaitingAi ||
    selfAssessmentFlowBusy ||
    finalEvaluationFlowBusy;

  const timelineOptimistic = useMemo(
    () => [...optimistic, ...selfAssessmentOptimistic, ...finalEvaluationOptimistic],
    [optimistic, selfAssessmentOptimistic, finalEvaluationOptimistic],
  );

  const selfAssessmentAwaitingLabel = selfAssessmentSubmitting
    ? "در حال ارسال خودارزیابی…"
    : selfAssessmentChat?.isRetryingAnalysis
      ? "در حال تلاش مجدد…"
      : selfAssessmentAnalysisPending
        ? "در حال تحلیل خودارزیابی با هوش مصنوعی…"
        : selfAssessmentAnalysisChatPending
          ? "در حال آماده‌سازی پاسخ تحلیل در گفتگو…"
          : undefined;

  const formBuilderShowInComposer = Boolean(
    formBuilder?.enabled &&
      (effectiveCanPost || Boolean(formBuilder.directAction)) &&
      !(formBuilder.directAction && layoutVariant === "fullscreen") &&
      !finalEvaluationChat?.showInlineForm &&
          !templateFinalFormChat?.showInlineForm,
  );

  const goalBoardGoals =
    goalAnchoredChat?.showCriteriaBoard !== false &&
    goalAnchoredChat?.goals?.length
      ? goalAnchoredChat.goals
      : null;
  const criterionChatEnabled =
    Boolean(goalBoardGoals) &&
    (goalAnchoredChat?.criterionChatEnabled ?? true);
  const immersive =
    layoutVariant === "immersive" || layoutVariant === "fullscreen";
  const timelineVariant =
    layoutVariant === "fullscreen"
      ? "fullscreen"
      : immersive
        ? "immersive"
        : "default";
  const composerVariant =
    layoutVariant === "fullscreen"
      ? "fullscreen"
      : immersive
        ? "sticky"
        : "default";

  const inEvaluateeSelfAssessmentComposerLock =
    Boolean(selfAssessmentChat) &&
    selfAssessmentAudience === "evaluatee" &&
    Boolean(selfAssessmentChat?.showInlineForm) &&
    Boolean(selfAssessmentChat?.fill?.canEdit);
  const evaluateeAwaitingSelfAssessmentStart =
    selfAssessmentAudience === "evaluatee" &&
    Boolean(selfAssessmentChat?.showStartCta);
  const useCriteriaWorkspace =
    Boolean(goalBoardGoals) &&
    !inEvaluateeSelfAssessmentComposerLock &&
    !evaluateeAwaitingSelfAssessmentStart;
  const goalComposerBlockedReason =
    goalAnchoredChat?.goalChatBlockedReason &&
    !goalAnchoredChat?.selfAssessmentFill?.canEdit &&
    !criterionChatEnabled
      ? goalAnchoredChat.goalChatBlockedReason
      : undefined;

  const goalAnchoredPhaseNoFreeText =
    !freeTextChat &&
    immersive &&
    Boolean(goalBoardGoals) &&
    posterRole != null;
  const hideFreeTextComposer = freeTextChat
    ? false
    : useCriteriaWorkspace ||
      inEvaluateeSelfAssessmentComposerLock ||
      goalAnchoredPhaseNoFreeText;

  const selfAssessmentStatusBanner =
    selfAssessmentChat &&
    (selfAssessmentChat.analysisError ||
      selfAssessmentChat.analysisChatPostError ||
      analysisWaitHint) ? (
      <div className="mb-3 space-y-2">
        {selfAssessmentChat.analysisError ||
        selfAssessmentChat.analysisChatPostError ? (
          <div className="rounded-xl border border-warning/35 bg-warning/5 px-3 py-3 text-xs leading-6 text-text-secondary">
            <p className="font-semibold text-text-primary">
              {selfAssessmentChat.analysisError
                ? "تحلیل خودارزیابی انجام نشد"
                : "نمایش پاسخ تحلیل در گفتگو انجام نشد"}
            </p>
            <p className="mt-1">
              {selfAssessmentChat.analysisError ??
                selfAssessmentChat.analysisChatPostError}
            </p>
            {selfAssessmentChat.onRetryAnalysis ? (
              <Button
                type="button"
                className="mt-3 h-9 rounded-xl bg-primary px-3 text-xs font-semibold text-white"
                disabled={selfAssessmentChat.isRetryingAnalysis}
                onClick={selfAssessmentChat.onRetryAnalysis}
              >
                تلاش مجدد
              </Button>
            ) : null}
          </div>
        ) : null}
        {analysisWaitHint &&
        (selfAssessmentAnalysisPending ||
          selfAssessmentAnalysisChatPending) ? (
          <p className="rounded-lg border border-border bg-surface px-3 py-2 text-[11px] leading-5 text-text-secondary">
            فرایند هنوز در حال انجام است. اگر مدت زیادی است، یک‌بار صفحه را
            رفرش کنید؛ وضعیت تحلیل از سرور بازیابی می‌شود.
          </p>
        ) : null}
      </div>
    ) : null;

  const inlineTimelineInserts = useMemo(() => {
    const inserts: EvaluationChatTimelineInlineInsert[] = [];

    if (selfAssessmentChat?.showInlineForm && selfAssessmentChat.fill) {
      inserts.push({
        key: "self-assessment",
        before: "self_assessment_analysis",
        content: (
          <EvaluationSelfAssessmentTimelineBlock
            goals={selfAssessmentChat.goals}
            responses={selfAssessmentChat.fill.responses}
            canEdit={selfAssessmentChat.fill.canEdit}
            onRateGoal={selfAssessmentChat.fill.onRateGoal}
            onSupplementaryNoteChange={
              selfAssessmentChat.fill.onSupplementaryNoteChange
            }
            onSubmit={selfAssessmentChat.fill.onSubmit}
            isSubmitting={selfAssessmentChat.fill.isSubmitting}
            audience={selfAssessmentChat.audience}
            evaluateeSubmitted={selfAssessmentChat.evaluateeSubmitted}
            authorName={selfAssessmentChat.authorName}
            createdAt={selfAssessmentChat.submittedAt}
          />
        ),
      });
    }

    if (templateFinalFormChat?.showInlineForm && templateFinalFormChat.fill) {
      const submitted = Boolean(templateFinalFormChat.submitted);
      const recapAfterAnalysis =
        submitted && hasPersistedFinalAnalysisSuccessMessage;
      const block = (
        <EvaluationTemplateFinalFormTimelineBlock
          formTitle={templateFinalFormChat.formTitle}
          questions={templateFinalFormChat.questions}
          responses={templateFinalFormChat.fill.responses}
          canEdit={recapAfterAnalysis ? false : templateFinalFormChat.fill.canEdit}
          onResponseChange={templateFinalFormChat.fill.onResponseChange}
          onSubmit={templateFinalFormChat.fill.onSubmit}
          isSubmitting={templateFinalFormChat.fill.isSubmitting}
          submitted={submitted}
          authorName={templateFinalFormChat.authorName}
          submittedAt={templateFinalFormChat.submittedAt}
          recapAfterAnalysis={recapAfterAnalysis}
        />
      );
      inserts.push({
        key: recapAfterAnalysis
          ? "template-final-evaluation-recap"
          : "template-final-evaluation",
        before: "final_evaluation_analysis",
        content: block,
      });
    }

    if (finalEvaluationChat?.showInlineForm && finalEvaluationChat.fill) {
      const formSubmitted = Boolean(finalEvaluationChat.evaluateeSubmitted);
      const recapAfterAnalysis =
        formSubmitted && hasPersistedFinalAnalysisSuccessMessage;
      const block = (
        <EvaluationFinalEvaluationTimelineBlock
          goals={finalEvaluationChat.goals}
          responses={finalEvaluationChat.fill.responses}
          canEdit={recapAfterAnalysis ? false : finalEvaluationChat.fill.canEdit}
          onRateGoal={finalEvaluationChat.fill.onRateGoal}
          onSupplementaryNoteChange={
            finalEvaluationChat.fill.onSupplementaryNoteChange
          }
          onSubmit={finalEvaluationChat.fill.onSubmit}
          isSubmitting={finalEvaluationChat.fill.isSubmitting}
          evaluateeSubmitted={formSubmitted}
          authorName={finalEvaluationChat.authorName}
          createdAt={finalEvaluationChat.submittedAt}
          recapAfterAnalysis={recapAfterAnalysis}
        />
      );
      inserts.push({
        key: recapAfterAnalysis ? "final-evaluation-recap" : "final-evaluation",
        before: "final_evaluation_analysis",
        content: block,
      });
    }

    return inserts;
  }, [
    finalEvaluationChat,
    hasPersistedFinalAnalysisSuccessMessage,
    selfAssessmentChat,
    templateFinalFormChat,
  ]);

  const inlineAfterMessages = selfAssessmentStatusBanner;

  const triggerFormBuilder = useCallback(() => {
    if (!formBuilder?.enabled || formBuilder.isGenerating) return;
    if (formBuilder.directAction) {
      formBuilder.onGenerate();
      return;
    }
    setFormBuilderOpen((open) => !open);
  }, [formBuilder]);

  const handleFormBuilderGenerate = () => {
    if (!formBuilder?.enabled || formBuilder.isGenerating) return;
    if (formBuilder.directAction) {
      formBuilder.onGenerate();
      return;
    }
    const trimmed = formBuilderPrompt.trim();
    if (!trimmed) return;
    formBuilder.onGenerate(trimmed);
    setFormBuilderOpen(false);
  };

  const timelineNode = (
    <EvaluationAiMessageTimeline
      messages={messages}
      optimisticMessages={timelineOptimistic}
      isLoading={messagesQuery.isLoading}
      isFetchingMore={messagesQuery.isFetchingNextPage}
      hasMorePages={Boolean(messagesQuery.hasNextPage)}
      isAwaitingAi={
        awaitingAi || selfAssessmentFlowBusy || finalEvaluationFlowBusy
      }
      awaitingStatusLabel={
        finalEvaluationFlowBusy
          ? finalEvaluationSubmitting
            ? "در حال ارسال ارزیابی نهایی…"
            : "در حال تهیه تحلیل نهایی (یک مرحله؛ معمولاً ۱ تا ۳ دقیقه)…"
          : selfAssessmentAwaitingLabel ??
            (awaitingSelfAssessmentAnalysis
              ? "در حال تحلیل خودارزیابی با هوش مصنوعی…"
              : undefined)
      }
      onLoadMore={loadMore}
      autoSyncPages={autoSyncAllPages}
      variant={timelineVariant}
      isChatBusy={isChatBusy}
      posterRole={posterRole}
      onFormSubmitReply={handleFormSubmitReply}
      providerErrorHumanMessageId={providerErrorHumanMessageId}
      onRetryProviderError={
        effectiveCanPost ? handleRetryProviderError : undefined
      }
      onRetryFinalAnalysis={
        posterRole === "EVALUATOR" ? handleRetryFinalAnalysis : undefined
      }
      showFormBuilderCta={Boolean(
        formBuilder?.enabled &&
          (effectiveCanPost || Boolean(formBuilder.directAction)) &&
          layoutVariant === "fullscreen" &&
          !useCriteriaWorkspace &&
          !finalEvaluationChat?.showInlineForm &&
          !templateFinalFormChat?.showInlineForm,
      )}
      onFormBuilderCta={triggerFormBuilder}
      formBuilderBusy={formBuilder?.isGenerating ?? false}
      formBuilderCtaLabel={
        formBuilder?.buttonLabel ??
        EVALUATION_SELF_ASSESSMENT_FORM_BUTTON_LABEL
      }
      formBuilderEmptyHint={formBuilder?.emptyStateHint}
      suppressSelfAssessmentAiForm={suppressSelfAssessmentAiForm}
      suppressFinalEvaluationAiForm={suppressFinalEvaluationAiForm}
      assignmentPhaseBoundaries={assignmentPhaseBoundaries}
      suppressEmptyState={useCriteriaWorkspace}
      inlineAfterMessages={inlineAfterMessages}
      inlineTimelineInserts={inlineTimelineInserts}
      selfAssessmentStartCta={
        selfAssessmentChat?.showStartCta
          ? {
              visible: true,
              label: EVALUATION_START_SELF_ASSESSMENT_CHAT_LABEL,
              busy: selfAssessmentChat.isStarting,
              onStart: selfAssessmentChat.onStart,
              hint: selfAssessmentChat.startHint,
            }
          : undefined
      }
    />
  );

  const criteriaChatEmpty =
    useCriteriaWorkspace &&
    !messagesQuery.isLoading &&
    messages.length === 0 &&
    optimistic.length === 0;

  return (
    <div
      className={`flex min-h-0 flex-1 flex-col ${layoutVariant === "fullscreen" ? "h-full" : ""} ${immersive ? "gap-0" : "gap-3"} ${className}`}
      dir="rtl"
    >
      {messagesError ? (
        <p className="shrink-0 rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-xs text-danger">
          بارگذاری پیام‌ها انجام نشد.
          <button
            type="button"
            className="mr-2 font-semibold underline"
            onClick={() => void messagesQuery.refetch()}
          >
            تلاش مجدد
          </button>
        </p>
      ) : null}
      {betweenTimelineAndComposer ? (
        <div className="my-3 shrink-0">{betweenTimelineAndComposer}</div>
      ) : null}
      {useCriteriaWorkspace && goalBoardGoals ? (
        <EvaluationCriteriaChatWorkspace
          goals={goalBoardGoals}
          canPost={effectiveCanPost && Boolean(posterRole)}
          isSending={isChatBusy}
          disabledReason={effectiveDisabledReason}
          goalChatBlockedReason={goalComposerBlockedReason}
          hideComposer={
            posterRole === "EVALUATEE" &&
            !criterionChatEnabled &&
            !goalAnchoredChat?.selfAssessmentFill?.canEdit
          }
          composerVariant={
            composerVariant === "default" ? "sticky" : "fullscreen"
          }
          onSend={(input) => sendMutation.mutate(input)}
          chatEmpty={criteriaChatEmpty}
          timeline={timelineNode}
        />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">{timelineNode}</div>
      )}
      {!hideFreeTextComposer ? (
        <EvaluationAiMessageComposer
          canPost={effectiveCanPost && Boolean(posterRole)}
          isSending={isChatBusy}
          onSend={handleSend}
          disabledReason={effectiveDisabledReason}
          variant={composerVariant}
          showFormBuilderButton={formBuilderShowInComposer}
          formBuilderOpen={formBuilderOpen}
          onToggleFormBuilder={triggerFormBuilder}
          formBuilderButtonLabel={
            formBuilder?.buttonLabel ??
            EVALUATION_SELF_ASSESSMENT_FORM_BUTTON_LABEL
          }
          formBuilderPanel={
            formBuilder?.enabled && !formBuilder.directAction ? (
              <AiChatFormBuilderPanel
                open={formBuilderOpen}
                onClose={() => setFormBuilderOpen(false)}
                prompt={formBuilderPrompt}
                onPromptChange={setFormBuilderPrompt}
                onGenerate={handleFormBuilderGenerate}
                isGenerating={formBuilder.isGenerating}
                title={formBuilder.title}
                description={formBuilder.description}
                placeholder={formBuilder.placeholder}
                generateLabel={formBuilder.generateLabel}
              />
            ) : null
          }
        />
      ) : null}
    </div>
  );
}