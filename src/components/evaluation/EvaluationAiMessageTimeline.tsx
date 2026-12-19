import { Bot, LoaderCircle, MessageSquare } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Button } from "../ui/Button";
import type { FormSubmission } from "@/core/forms/types";
import type { EvaluationAssignmentAiMessage } from "../../evaluation/api";
import type { AssignmentAiPosterRole } from "../../evaluation/evaluationAssignmentAiFormOwnership";
import { EvaluationAiChatMessageBubble } from "./EvaluationAiChatMessageBubble";
import { EvaluationAiChatProviderError } from "./EvaluationAiChatProviderError";

const SCROLL_TOP_LOAD_THRESHOLD = 72;

type Props = {
  messages: EvaluationAssignmentAiMessage[];
  optimisticMessages?: EvaluationAssignmentAiMessage[];
  isLoading: boolean;
  isFetchingMore: boolean;
  hasMorePages: boolean;
  isAwaitingAi: boolean;
  onLoadMore: () => void;
  autoSyncPages?: boolean;
  variant?: "default" | "immersive";
  isChatBusy?: boolean;
  posterRole?: AssignmentAiPosterRole | null;
  onFormSubmitReply?: (
    replyToAiMessageId: string,
    submission: FormSubmission,
  ) => Promise<boolean>;
  providerErrorHumanMessageId?: string | null;
  onRetryProviderError?: (humanMessageId: string) => void;
};

export function EvaluationAiMessageTimeline({
  messages,
  optimisticMessages = [],
  isLoading,
  isFetchingMore,
  hasMorePages,
  isAwaitingAi,
  onLoadMore,
  autoSyncPages = false,
  variant = "default",
  isChatBusy = false,
  posterRole = null,
  onFormSubmitReply,
  providerErrorHumanMessageId = null,
  onRetryProviderError,
}: Props) {
  const immersive = variant === "immersive";
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [stickToBottom, setStickToBottom] = useState(true);
  const prevScrollHeightRef = useRef(0);
  const prevLengthRef = useRef(0);
  const loadingOlderRef = useRef(false);

  const merged = useMemo(
    () => [...messages, ...optimisticMessages],
    [messages, optimisticMessages],
  );

  useEffect(() => {
    if (!autoSyncPages || !hasMorePages || isFetchingMore) return;
    onLoadMore();
  }, [autoSyncPages, hasMorePages, isFetchingMore, onLoadMore]);

  const showLoadOlder = hasMorePages && !autoSyncPages;

  const loadOlder = useCallback(() => {
    if (isFetchingMore || loadingOlderRef.current) return;
    const el = scrollRef.current;
    if (el) prevScrollHeightRef.current = el.scrollHeight;
    loadingOlderRef.current = true;
    onLoadMore();
  }, [isFetchingMore, onLoadMore]);

  useEffect(() => {
    if (!isFetchingMore) {
      loadingOlderRef.current = false;
    }
  }, [isFetchingMore]);

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
  const grew = merged.length > prevLengthRef.current;
    if (grew && stickToBottom) {
      el.scrollTop = el.scrollHeight;
    } else if (prevScrollHeightRef.current > 0) {
      const delta = el.scrollHeight - prevScrollHeightRef.current;
      el.scrollTop += delta;
      prevScrollHeightRef.current = 0;
    }
    prevLengthRef.current = merged.length;
  }, [merged.length, stickToBottom, isAwaitingAi, providerErrorHumanMessageId]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
    setStickToBottom(nearBottom);
    if (
      el.scrollTop < SCROLL_TOP_LOAD_THRESHOLD &&
      showLoadOlder &&
      !isFetchingMore &&
      !loadingOlderRef.current
    ) {
      loadOlder();
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {showLoadOlder ? (
        <MotionButtonLoadOlder
          isFetching={isFetchingMore}
          onClick={loadOlder}
        />
      ) : null}
      <div
        ref={scrollRef}
        onScroll={onScroll}
        className={`min-h-0 flex-1 basis-0 space-y-3 overflow-y-auto overscroll-contain p-1 sm:p-2 ${
          immersive
            ? "bg-transparent"
            : "rounded-xl border border-border bg-background/40 p-3"
        }`}
        role="log"
        aria-live="polite"
        aria-relevant="additions"
      >
        {isLoading && merged.length === 0 ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-text-secondary">
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            در حال بارگذاری پیام‌ها…
          </div>
        ) : null}
        {!isLoading && merged.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-10 text-center sm:py-14">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Bot className="size-6" aria-hidden="true" />
            </span>
            <p className="mt-4 text-sm font-semibold text-text-primary">
              گفت‌وگوی ارزیابی شما
            </p>
            <p className="mt-2 max-w-md text-xs leading-6 text-text-secondary">
              درباره عملکرد، اهداف و خودارزیابی با دستیار هوشمند صحبت کنید.
              پیام‌های شما برای ارزیاب و ارزیابی‌شونده مشترک است.
            </p>
            <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-teal-600 dark:text-teal-400">
              <MessageSquare className="size-3.5" aria-hidden="true" />
              اولین پیام را در کادر پایین بنویسید.
            </p>
          </div>
        ) : null}
        {merged.map((message) => (
          <MotionFragment
            key={message.id}
            message={message}
            allMessages={merged}
            isChatBusy={isChatBusy}
            posterRole={posterRole}
            onFormSubmitReply={onFormSubmitReply}
            onRetryHumanMessage={onRetryProviderError}
            providerErrorHumanMessageId={providerErrorHumanMessageId}
            showEphemeralProviderError={
              Boolean(providerErrorHumanMessageId) &&
              message.id === providerErrorHumanMessageId &&
              !messages.some(
                (stored) =>
                  stored.humanMessageId === providerErrorHumanMessageId &&
                  stored.senderRole === "AI",
              )
            }
            onRetryEphemeral={() => {
              if (providerErrorHumanMessageId && onRetryProviderError) {
                onRetryProviderError(providerErrorHumanMessageId);
              }
            }}
          />
        ))}
        {optimisticMessages.some((m) => m.senderRole !== "AI") && isAwaitingAi ? (
          <div
            className="rounded-2xl border border-dashed border-primary/30 bg-primary/5 p-4 text-sm text-text-secondary"
            aria-busy="true"
          >
            <LoaderCircle
              className="mb-2 size-4 animate-spin text-primary"
              aria-hidden="true"
            />
            دستیار در حال آماده‌سازی پاسخ است…
          </div>
        ) : null}
      </div>
      {hasMorePages && autoSyncPages && isFetchingMore ? (
        <p className="mt-2 text-center text-xs text-text-secondary">
          در حال همگام‌سازی تاریخچه…
        </p>
      ) : null}
    </div>
  );
}

function MotionFragment({
  message,
  allMessages,
  isChatBusy,
  posterRole,
  onFormSubmitReply,
  onRetryHumanMessage,
  showEphemeralProviderError,
  onRetryEphemeral,
}: {
  message: EvaluationAssignmentAiMessage;
  allMessages: EvaluationAssignmentAiMessage[];
  isChatBusy?: boolean;
  posterRole?: AssignmentAiPosterRole | null;
  onFormSubmitReply?: (
    replyToAiMessageId: string,
    submission: FormSubmission,
  ) => Promise<boolean>;
  onRetryHumanMessage?: (humanMessageId: string) => void;
  providerErrorHumanMessageId?: string | null;
  showEphemeralProviderError: boolean;
  onRetryEphemeral: () => void;
}) {
  return (
    <>
      <EvaluationAiChatMessageBubble
        message={message}
        allMessages={allMessages}
        isChatBusy={isChatBusy}
        posterRole={posterRole}
        onFormSubmitReply={onFormSubmitReply}
        onRetryHumanMessage={onRetryHumanMessage}
      />
      {showEphemeralProviderError ? (
        <EvaluationAiChatProviderError
          isChatBusy={isChatBusy}
          onRetry={onRetryEphemeral}
        />
      ) : null}
    </>
  );
}

function MotionButtonLoadOlder({
  isFetching,
  onClick,
}: {
  isFetching: boolean;
  onClick: () => void;
}) {
  return (
    <div className="mb-2 flex justify-center">
      <Button
        type="button"
        onClick={onClick}
        disabled={isFetching}
        className="h-9 rounded-full border border-border bg-surface px-4 text-xs font-semibold text-text-primary disabled:opacity-50"
      >
        {isFetching ? (
          <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
        ) : null}
        بارگذاری پیام‌های قدیمی‌تر
      </Button>
    </div>
  );
}