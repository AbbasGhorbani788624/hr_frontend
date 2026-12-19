import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useState, type ReactNode } from "react";
import { toast } from "sonner";
import type { FormSubmission } from "@/core/forms/types";
import { EvaluationAiMessageComposer } from "../components/evaluation/EvaluationAiMessageComposer";
import { EvaluationAiMessageTimeline } from "../components/evaluation/EvaluationAiMessageTimeline";
import {
  getEvaluationAssignmentAiConversation,
  postEvaluationAssignmentAiMessage,
  type EvaluationAssignmentAiMessage,
} from "./api";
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
  layoutVariant?: "default" | "immersive";
  betweenTimelineAndComposer?: ReactNode;
  extraInvalidateQueryKeys?: readonly (readonly unknown[])[];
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
}: Props) {
  const queryClient = useQueryClient();
  const [awaitingAi, setAwaitingAi] = useState(false);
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
        return;
      }
      const tempHuman: EvaluationAssignmentAiMessage = {
        id: `optimistic-${Date.now()}`,
        conversationId: "",
        senderRole: posterRole,
        senderUserId: null,
        senderName: posterName ?? null,
        content: body.content,
        createdAt: new Date().toISOString(),
      };
      setOptimistic([tempHuman]);
      setProviderErrorHumanMessageId(null);
      setAwaitingAi(true);
    },
    onSuccess: async (data) => {
      setOptimistic([]);
      setAwaitingAi(false);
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

  const immersive = layoutVariant === "immersive";

  return (
    <div
      className={`flex min-h-0 flex-1 flex-col ${immersive ? "gap-0" : "gap-3"} ${className}`}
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
        onLoadMore={loadMore}
        autoSyncPages={autoSyncAllPages}
        variant={immersive ? "immersive" : "default"}
        isChatBusy={isChatBusy}
        posterRole={posterRole}
        onFormSubmitReply={handleFormSubmitReply}
        providerErrorHumanMessageId={providerErrorHumanMessageId}
        onRetryProviderError={
          effectiveCanPost ? handleRetryProviderError : undefined
        }
      />
      {betweenTimelineAndComposer ? (
        <div className="min-h-0 shrink-0 overflow-y-auto">
          {betweenTimelineAndComposer}
        </div>
      ) : null}
      <EvaluationAiMessageComposer
        canPost={effectiveCanPost && Boolean(posterRole)}
        isSending={isChatBusy}
        onSend={handleSend}
        disabledReason={effectiveDisabledReason}
        variant={immersive ? "sticky" : "default"}
      />
    </div>
  );
}