"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ChatSessionStorageOptions } from "@/lib/chat-session-storage";
import type { ChatMessage } from "@/types/message";
import { fetchAssistantResponse } from "@/lib/services/chat-response.service";
import { ChatApiError } from "@/lib/services/ai-api.service";
import { getChatErrorMessage } from "@/lib/chat-errors";
import { buildChatApiHistory } from "@/lib/utils/chat-history";
import type { AdaptedChatResponse } from "@/lib/adapters/chat-response.adapter";
import {
  canRetryAssistantMessage,
  createChatIdempotencyKey,
} from "@/lib/chat-retry";
import {
  clearChatSession,
  loadChatSession,
  markInterruptedMessages,
  saveChatSession,
  type ChatSessionAttempt,
} from "@/lib/chat-session-storage";
import type { ChatApiRequest } from "@/lib/schemas/chat-api.schema";
import {
  getServerCancelledAssistantFields,
  getUserCancelledAssistantFields,
  isAbortError,
  isServerCancellationError,
} from "@/lib/chat-cancellation";
import {
  getTimeoutAssistantFields,
  isUpstreamTimeoutError,
  scheduleChatRequestTimeout,
  type ChatAbortReason,
} from "@/lib/chat-timeout";
import {
  isActiveRequestGeneration,
  isConversationTurnOrderValid,
  mapAssistantMessageUpdate,
  nextRequestGeneration,
} from "@/lib/chat-message-order";

export type ChatConversationSummary = {
  id: string;
  title: string;
  updatedAt: string;
  preview: string;
};

export type UseChatSessionOptions = {
  /** Server-owned conversation (e.g. evaluation self-assessment). */
  conversationId?: string | null;
  /** Persists messages under a dedicated sessionStorage key. */
  storageScope?: string | null;
  /** Keep the pinned conversationId when clearing the UI transcript. */
  lockConversation?: boolean;
};

function createId(prefix: string): string {
  const id =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2, 12);
  return `${prefix}_${id}`;
}

function createResponse(blocks: ChatMessage["content"]["blocks"]) {
  return { version: 1 as const, blocks };
}

function copyChatApiRequest(request: ChatApiRequest): ChatApiRequest {
  return {
    messages: request.messages.map((message) => ({ ...message })),
    ...(request.conversationId
      ? { conversationId: request.conversationId }
      : {}),
  };
}

function presentationFromAdaptedError(
  error: NonNullable<AdaptedChatResponse["error"]>,
  httpStatus?: number
) {
  return {
    errorMessage: getChatErrorMessage({
      code: error.code,
      message: error.message,
      httpStatus,
    }),
    retryable: error.retryable ?? false,
    errorCode: error.code,
  };
}

function presentationFromThrownError(error: unknown) {
  if (error instanceof ChatApiError) {
    return {
      errorMessage: error.message,
      retryable: error.retryable ?? false,
      errorCode: error.code,
    };
  }
  if (
    error instanceof Error &&
    /[\u0600-\u06FF]/.test(error.message)
  ) {
    return {
      errorMessage: error.message,
      retryable: true,
      errorCode: undefined,
    };
  }
  return {
    errorMessage:
      "ارتباط با دستیار برقرار نشد. اتصال را بررسی کنید و دوباره تلاش کنید.",
    retryable: true,
    errorCode: undefined,
  };
}

export function useChatSession(
  ownerId: string | null = null,
  options: UseChatSessionOptions = {},
) {
  const fixedConversationId = options.conversationId ?? null;
  const storageScope = options.storageScope ?? null;
  const lockConversation =
    options.lockConversation ?? Boolean(fixedConversationId);

  const storageOptions = useMemo<ChatSessionStorageOptions>(
    () => ({ ownerId, scope: storageScope }),
    [ownerId, storageScope],
  );

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);
  const messagesRef = useRef<ChatMessage[]>([]);
  const conversationId = useRef<string | undefined>(undefined);
  const attempts = useRef<Record<string, ChatSessionAttempt>>({});
  const activeRequest = useRef<AbortController | null>(null);
  const activeAssistantId = useRef<string | null>(null);
  const requestPending = useRef(false);
  const clearActiveTimeout = useRef<(() => void) | null>(null);
  const activeRequestGeneration = useRef(0);
  const activeConversationGeneration = useRef(0);
  const isHydratedRef = useRef(false);

  const persistSnapshot = useCallback(
    (nextMessages = messagesRef.current) => {
      saveChatSession(
        {
          version: 1,
          conversationId: conversationId.current ?? null,
          messages: nextMessages,
          attempts: { ...attempts.current },
          updatedAt: new Date().toISOString(),
        },
        storageOptions,
      );
    },
    [storageOptions],
  );

  const commitMessages = useCallback(
    (nextMessages: ChatMessage[], persist = true) => {
      messagesRef.current = nextMessages;
      setMessages(nextMessages);
      if (persist) persistSnapshot(nextMessages);
    },
    [persistSnapshot]
  );

  const updateMessages = useCallback(
    (
      update: (current: ChatMessage[]) => ChatMessage[],
      persist = true
    ) => {
      commitMessages(update(messagesRef.current), persist);
    },
    [commitMessages]
  );

  const stopRequestTimeout = useCallback(() => {
    clearActiveTimeout.current?.();
    clearActiveTimeout.current = null;
  }, []);

  useEffect(() => {
    isHydratedRef.current = false;
    setIsHydrated(false);

    if (fixedConversationId) {
      conversationId.current = fixedConversationId;
    }

    const snapshot = loadChatSession(storageOptions);
    const snapshotMatchesPinned =
      !fixedConversationId ||
      !snapshot?.conversationId ||
      snapshot.conversationId === fixedConversationId;

    if (snapshot && snapshotMatchesPinned) {
      conversationId.current =
        fixedConversationId ?? snapshot.conversationId ?? undefined;
      attempts.current = snapshot.attempts;
      const restoredMessages = markInterruptedMessages(snapshot.messages);
      messagesRef.current = restoredMessages;
      setMessages(restoredMessages);
      if (
        snapshot.messages.some(
          (message) =>
            message.role === "assistant" &&
            (message.status === "pending" || message.status === "streaming"),
        )
      ) {
        persistSnapshot(restoredMessages);
      }
    } else if (fixedConversationId) {
      conversationId.current = fixedConversationId;
      attempts.current = {};
      messagesRef.current = [];
      setMessages([]);
      persistSnapshot([]);
    }

    isHydratedRef.current = true;
    setIsHydrated(true);
  }, [fixedConversationId, storageOptions, persistSnapshot]);

  useEffect(
    () => () => {
      const interruptedMessages = markInterruptedMessages(messagesRef.current);
      messagesRef.current = interruptedMessages;
      persistSnapshot(interruptedMessages);
      activeRequest.current?.abort();
      activeRequest.current = null;
      activeAssistantId.current = null;
      requestPending.current = false;
      activeRequestGeneration.current = nextRequestGeneration();
      stopRequestTimeout();
    },
    [persistSnapshot, stopRequestTimeout]
  );

  const cancelRequest = useCallback(() => {
    const request = activeRequest.current;
    if (!request) return false;

    const assistantId = activeAssistantId.current;
    activeRequest.current = null;
    activeAssistantId.current = null;
    requestPending.current = false;
    activeRequestGeneration.current = nextRequestGeneration();
    stopRequestTimeout();
    request.abort();
    setIsLoading(false);
    if (assistantId) {
      updateMessages((current) =>
        current.map((message) =>
          message.id === assistantId
            ? { ...message, ...getUserCancelledAssistantFields() }
            : message
        )
      );
    }
    return true;
  }, [stopRequestTimeout, updateMessages]);

  const runAssistantRequest = useCallback(
    async (
      userText: string,
      historyMessages: ChatMessage[],
      assistantId: string,
      attempt: ChatSessionAttempt
    ): Promise<boolean> => {
      const history = buildChatApiHistory(historyMessages);
      const generation = nextRequestGeneration();
      activeRequestGeneration.current = generation;
      const conversationGeneration = activeConversationGeneration.current;
      let requestConversationId = conversationId.current;
      const isCurrent = () =>
        isActiveRequestGeneration(
          generation,
          activeRequestGeneration.current
        ) &&
        conversationGeneration === activeConversationGeneration.current &&
        conversationId.current === requestConversationId;
      const patchAssistant = (
        mode: "stream" | "terminal",
        map: (message: ChatMessage) => ChatMessage,
        persist = true
      ) => {
        if (!isCurrent()) return;
        updateMessages(
          (current) => mapAssistantMessageUpdate(current, assistantId, mode, map),
          persist
        );
      };

      const controller = new AbortController();
      const requestAbortReasonRef = { current: "none" as ChatAbortReason };
      let lastProgressPersistAt = Date.now();
      activeRequest.current = controller;
      activeAssistantId.current = assistantId;
      requestPending.current = true;
      stopRequestTimeout();
      const clearRequestTimeout = scheduleChatRequestTimeout(() => {
        if (activeRequest.current !== controller || !isCurrent()) return;
        requestAbortReasonRef.current = "timeout";
        controller.abort();
      });
      clearActiveTimeout.current = clearRequestTimeout;
      setIsLoading(true);

      try {
        const result = await fetchAssistantResponse(
          {
            latestUserMessage: userText,
            history,
            conversationId: conversationId.current,
          },
          {
            signal: controller.signal,
            idempotencyKey: attempt.idempotencyKey,
            preparedRequest: attempt.request,
            onConversationId: (id) => {
              if (!isCurrent() || controller.signal.aborted) return;
              if (requestConversationId && requestConversationId !== id) {
                throw new Error(
                  "The request belongs to a different active Conversation."
                );
              }
              requestConversationId = id;
              conversationId.current = id;
            },
            onRequestPrepared: (request) => {
              if (!isCurrent() || controller.signal.aborted) return;
              const existingAttempt = attempts.current[assistantId];
              if (
                !existingAttempt ||
                existingAttempt.idempotencyKey !== attempt.idempotencyKey
              ) {
                return;
              }
              if (existingAttempt.request) {
                if (
                  JSON.stringify(existingAttempt.request) !==
                  JSON.stringify(request)
                ) {
                  throw new Error(
                    "The request payload for this Attempt cannot be changed."
                  );
                }
                return;
              }
              attempts.current = {
                ...attempts.current,
                [assistantId]: {
                  ...existingAttempt,
                  request: copyChatApiRequest(request),
                },
              };
              persistSnapshot();
            },
            onProgress: (progress) => {
              if (!isCurrent() || controller.signal.aborted) return;
              patchAssistant(
                "stream",
                (message) => ({
                  ...message,
                  content: progress.response,
                  status: "streaming",
                }),
                false
              );
              const now = Date.now();
              if (now - lastProgressPersistAt >= 1000) {
                lastProgressPersistAt = now;
                persistSnapshot();
              }
            },
          }
        );
        if (controller.signal.aborted) {
          if (requestAbortReasonRef.current === "timeout") {
            patchAssistant("terminal", (message) => ({
              ...message,
              content:
                message.content.blocks.length > 0
                  ? message.content
                  : createResponse([]),
              ...getTimeoutAssistantFields(),
            }));
          }
          return false;
        }

        if (!isCurrent()) return false;

        const assistantError =
          result.status === "error" && result.error
            ? presentationFromAdaptedError(result.error)
            : null;
        if (result.status !== "error") {
          const nextAttempts = { ...attempts.current };
          delete nextAttempts[assistantId];
          attempts.current = nextAttempts;
        }
        patchAssistant("terminal", (message) => ({
          ...message,
          content: result.response,
          status: result.status === "error" ? "error" : "complete",
          errorMessage:
            assistantError?.errorMessage ??
            (result.status === "error"
              ? "پاسخ دستیار معتبر نبود."
              : undefined),
          retryable:
            result.status === "error"
              ? assistantError?.retryable ?? false
              : undefined,
          errorCode:
            result.status === "error" ? assistantError?.errorCode : undefined,
        }));
        return result.status !== "error";
      } catch (error) {
        if (!isCurrent()) return false;
        if (isUpstreamTimeoutError(error)) {
          patchAssistant("terminal", (message) => ({
            ...message,
            content:
              message.content.blocks.length > 0
                ? message.content
                : createResponse([]),
            ...getTimeoutAssistantFields(error),
          }));
          return false;
        }
        if (
          requestAbortReasonRef.current === "timeout" &&
          (controller.signal.aborted || isAbortError(error))
        ) {
          patchAssistant("terminal", (message) => ({
            ...message,
            content:
              message.content.blocks.length > 0
                ? message.content
                : createResponse([]),
            ...getTimeoutAssistantFields(),
          }));
          return false;
        }
        if (controller.signal.aborted || isAbortError(error)) {
          patchAssistant("terminal", (message) => ({
            ...message,
            ...getUserCancelledAssistantFields(),
          }));
          return false;
        }
        if (isServerCancellationError(error)) {
          patchAssistant("terminal", (message) => ({
            ...message,
            content:
              message.content.blocks.length > 0
                ? message.content
                : createResponse([]),
            ...getServerCancelledAssistantFields(error),
          }));
          return false;
        }
        const assistantError = presentationFromThrownError(error);
        patchAssistant("terminal", (message) => ({
          ...message,
          content:
            message.content.blocks.length > 0
              ? message.content
              : createResponse([]),
          status: "error",
          errorMessage: assistantError.errorMessage,
          retryable: assistantError.retryable,
          errorCode: assistantError.errorCode,
        }));
        return false;
      } finally {
        if (clearActiveTimeout.current === clearRequestTimeout) {
          clearRequestTimeout();
          clearActiveTimeout.current = null;
        }
        if (activeRequest.current === controller && isCurrent()) {
          activeRequest.current = null;
          activeAssistantId.current = null;
          requestPending.current = false;
          setIsLoading(false);
        }
      }
    },
    [persistSnapshot, stopRequestTimeout, updateMessages]
  );

  const sendMessage = useCallback(
    async (rawText: string): Promise<boolean> => {
      const text = rawText.trim();
      if (!isHydratedRef.current || !text || requestPending.current) {
        return false;
      }
      if (!isConversationTurnOrderValid(messages)) return false;

      const now = new Date().toISOString();
      const userMessage: ChatMessage = {
        id: createId("user"),
        role: "user",
        createdAt: now,
        content: createResponse([{ type: "text", content: text }]),
        status: "complete",
      };
      const assistantId = createId("assistant");
      const pendingAssistant: ChatMessage = {
        id: assistantId,
        role: "assistant",
        createdAt: now,
        content: createResponse([]),
        status: "pending",
      };
      const historyMessages = [...messages, userMessage];
      const nextThread = [...historyMessages, pendingAssistant];
      if (!isConversationTurnOrderValid(nextThread)) return false;

      const attempt: ChatSessionAttempt = {
        idempotencyKey: createChatIdempotencyKey(),
      };
      attempts.current = { ...attempts.current, [assistantId]: attempt };
      commitMessages(nextThread);
      return runAssistantRequest(text, historyMessages, assistantId, attempt);
    },
    [commitMessages, messages, runAssistantRequest]
  );

  const retryAssistant = useCallback(
    async (assistantMessageId: string): Promise<boolean> => {
      if (requestPending.current) return false;

      const failedIndex = messages.findIndex(
        (message) => message.id === assistantMessageId
      );
      if (failedIndex < 0) return false;
      const failedMessage = messages[failedIndex];
      if (!canRetryAssistantMessage(failedMessage, false)) return false;
      const attempt = attempts.current[assistantMessageId];
      if (!attempt?.request) return false;

      let userIndex = -1;
      for (let index = failedIndex - 1; index >= 0; index -= 1) {
        if (messages[index].role === "user") {
          userIndex = index;
          break;
        }
      }
      if (userIndex < 0) return false;

      const historyMessages = messages.slice(0, userIndex + 1);
      const userMessage = historyMessages[userIndex];
      const userText = userMessage.content.blocks
        .filter((block) => block.type === "text")
        .map((block) => (block.type === "text" ? block.content : ""))
        .join("\n")
        .trim();
      if (!userText) return false;

      updateMessages((current) =>
        current.map((message) =>
          message.id === assistantMessageId
            ? {
                ...message,
                status: "pending",
                errorMessage: undefined,
                errorCode: undefined,
                retryable: undefined,
                content: createResponse([]),
              }
            : message
        )
      );

      return runAssistantRequest(
        userText,
        historyMessages,
        assistantMessageId,
        attempt
      );
    },
    [messages, runAssistantRequest, updateMessages]
  );

  const startNewChat = useCallback(() => {
    cancelRequest();
    activeRequestGeneration.current = nextRequestGeneration();
    activeConversationGeneration.current += 1;
    attempts.current = {};
    if (lockConversation && fixedConversationId) {
      conversationId.current = fixedConversationId;
      commitMessages([], true);
      return;
    }
    conversationId.current = undefined;
    commitMessages([], false);
    persistSnapshot([]);
    clearChatSession(storageOptions);
  }, [
    cancelRequest,
    commitMessages,
    fixedConversationId,
    lockConversation,
    persistSnapshot,
    storageOptions,
  ]);

  return {
    messages,
    isLoading,
    isHydrated,
    cancelRequest,
    retryAssistant,
    sendMessage,
    startNewChat,
  };
}
