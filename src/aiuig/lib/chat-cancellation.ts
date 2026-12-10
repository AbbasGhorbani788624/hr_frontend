import type { ChatMessage } from "@/types/message";
import { ChatApiError } from "@/lib/services/ai-api.service";

export const USER_CANCELLED_CODE = "USER_CANCELLED";
export const USER_CANCELLED_MESSAGE = "تولید پاسخ متوقف شد.";
export const SERVER_CANCELLED_CODE = "CANCELLED";

export function isAbortError(error: unknown): boolean {
  if (error instanceof DOMException && error.name === "AbortError") {
    return true;
  }
  return error instanceof Error && error.name === "AbortError";
}

export function getUserCancelledAssistantFields(): Pick<
  ChatMessage,
  "status" | "errorMessage" | "errorCode" | "retryable"
> {
  return {
    status: "cancelled",
    errorMessage: USER_CANCELLED_MESSAGE,
    errorCode: USER_CANCELLED_CODE,
    retryable: true,
  };
}

export function getServerCancelledAssistantFields(error: ChatApiError): Pick<
  ChatMessage,
  "status" | "errorMessage" | "errorCode" | "retryable"
> {
  return {
    status: "cancelled",
    errorMessage: error.message,
    errorCode: error.code ?? SERVER_CANCELLED_CODE,
    retryable: error.retryable ?? false,
  };
}

export function isServerCancellationError(
  error: unknown
): error is ChatApiError {
  return error instanceof ChatApiError && error.code === SERVER_CANCELLED_CODE;
}