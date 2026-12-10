import type { ChatMessage } from "@/types/message";
import { ChatApiError } from "@/lib/services/ai-api.service";
import { getChatErrorMessage } from "@/lib/chat-errors";

/** Align with backend `REQUEST_TIMEOUT_MS` (provider wall-clock). */
export const CHAT_REQUEST_TIMEOUT_MS = 60_000;

export const UPSTREAM_TIMEOUT_CODE = "UPSTREAM_TIMEOUT";

export type ChatAbortReason = "none" | "user" | "timeout";

export function getTimeoutAssistantFields(
  error?: ChatApiError
): Pick<
  ChatMessage,
  "status" | "errorMessage" | "errorCode" | "retryable"
> {
  return {
    status: "error",
    errorMessage: getChatErrorMessage({
      code: UPSTREAM_TIMEOUT_CODE,
      message: error?.message,
      httpStatus: error?.status ?? 504,
    }),
    errorCode: UPSTREAM_TIMEOUT_CODE,
    retryable: error?.retryable ?? true,
  };
}

export function isUpstreamTimeoutError(
  error: unknown
): error is ChatApiError {
  return (
    error instanceof ChatApiError && error.code === UPSTREAM_TIMEOUT_CODE
  );
}

export function scheduleChatRequestTimeout(
  onTimeout: () => void,
  timeoutMs: number = CHAT_REQUEST_TIMEOUT_MS
): () => void {
  const timer = setTimeout(onTimeout, timeoutMs);
  return () => clearTimeout(timer);
}