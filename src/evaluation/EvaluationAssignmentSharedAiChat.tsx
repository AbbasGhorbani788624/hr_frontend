import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useState, type ReactNode } from "react";
import { toast } from "sonner";
import type { FormSubmission } from "@/core/forms/types";
import { AiChatFormBuilderPanel } from "../components/ai/AiChatFormBuilderPanel";
import { EvaluationAiMessageComposer } from "../components/evaluation/EvaluationAiMessageComposer";
import { EvaluationAiMessageTimeline } from "../components/evaluation/EvaluationAiMessageTimeline";
import {
  getEvaluationAssignmentAiConversation,
  postEvaluationAssignmentAiMessage,
  type EvaluationAssignmentAiMessage,
  type EvaluationGoal,
} from "./api";
import { EvaluationGoalContextMessageComposer } from "../components/evaluation/EvaluationGoalContextMessageComposer";
import {
  buildSelfAssessmentFormRequestMessage,
  evaluationAiConversationKey,
  evaluationAiMessagesKey,
  evaluationSelfAssessmentKey,
  isSelfAssessmentFormRequestMessage,
} from "./evaluationAiChatKeys";
import { useEvaluationAiMessages } from "./hooks/useEvaluationAiMessages";
import { getApiErrorMessage } from "../lib/api";
import { resolveAssignmentAiComposerAccess } from "./evaluationAssignmentAiComposerGate";
import type { AssignmentAiPosterRole } from "./evaluationAssignmentAiFormOwnership";
import { EVALUATION_SELF_ASSESSMENT_FORM_BUTTON_LABEL } from "./evaluationFormBuilderLabels";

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
  formBuilder,
  goalAnchoredChat,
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

  useQuery({
    queryKey: evaluationAiConversationKey(companyId, assignmentId),
    queryFn: () =>
      getEvaluationAssignmentAiConversation(companyId, assignmentId),
  });

  const messagesQuery = useEvaluationAiMessages(
    companyId,
    assignmentId,
    Boolean(companyId && assignmentId),
  );
  const messages = messagesQuery.messages;

  const messagesError = messagesQuery.isError;

  const timelineMessages = [...messages, ...optimistic];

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

  const isChatBusy = sendMutation.isPending || awaitingAi;

  const immersive =
    layoutVariant === "immersive" || layoutVariant === "fullscreen";
  const timelineVariant =
    layoutVariant === "fullscreen" ? "fullscreen" : immersive ? "immersive" : "default";
  const composerVariant =
    layoutVariant === "fullscreen"
      ? "fullscreen"
      : immersive
        ? "sticky"
        : "default";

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

  return (
    <div
      className={`flex min-h-0 flex-1 flex-col ${layoutVariant === "fullscreen" ? "h-full" : ""} ${immersive ? "gap-0" : "gap-3"} ${className}`}
      dir="rtl"
    >
      {messagesError ? (
        <p className="shrink-0 rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-xs text-danger">
          بارگذاری پیام‌ها انجام نشد. صفحه را رفرش کنید.
        </p>
      ) : null}
      <EvaluationAiMessageTimeline
        messages={messages}
        optimisticMessages={optimistic}
        isLoading={messagesQuery.isLoading}
        isFetchingMore={messagesQuery.isFetchingNextPage}
        hasMorePages={Boolean(messagesQuery.hasNextPage)}
        isAwaitingAi={awaitingAi}
        awaitingStatusLabel={
          awaitingSelfAssessmentAnalysis
            ? "در حال تحلیل خودارزیابی با هوش مصنوعی…"
            : undefined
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
        showFormBuilderCta={Boolean(
          formBuilder?.enabled &&
            (effectiveCanPost || Boolean(formBuilder.directAction)) &&
            layoutVariant === "fullscreen",
        )}
        onFormBuilderCta={triggerFormBuilder}
        formBuilderBusy={formBuilder?.isGenerating ?? false}
        formBuilderCtaLabel={
          formBuilder?.buttonLabel ?? EVALUATION_SELF_ASSESSMENT_FORM_BUTTON_LABEL
        }
        formBuilderEmptyHint={formBuilder?.emptyStateHint}
      />
      {betweenTimelineAndComposer ? (
        <div className="min-h-0 shrink-0 overflow-y-auto">
          {betweenTimelineAndComposer}
        </div>
      ) : null}
      {goalAnchoredChat && effectiveCanPost && Boolean(posterRole) ? (
        <EvaluationGoalContextMessageComposer
          goals={goalAnchoredChat.goals}
          isSending={isChatBusy}
          disabledReason={effectiveDisabledReason}
          variant={composerVariant}
          onSend={(input) => sendMutation.mutate(input)}
        />
      ) : (
        <EvaluationAiMessageComposer
          canPost={effectiveCanPost && Boolean(posterRole)}
          isSending={isChatBusy}
          onSend={handleSend}
          disabledReason={effectiveDisabledReason}
          variant={composerVariant}
          showFormBuilderButton={Boolean(
            formBuilder?.enabled &&
              (effectiveCanPost || Boolean(formBuilder.directAction)),
          )}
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
      )}
    </div>
  );
}