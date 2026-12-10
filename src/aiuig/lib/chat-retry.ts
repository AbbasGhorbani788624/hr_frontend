import type { ChatMessage } from "@/types/message";

const RETRYABLE_ASSISTANT_STATUSES = new Set<NonNullable<ChatMessage["status"]>>([
  "error",
  "cancelled",
]);

export function createChatIdempotencyKey(): string {
  if (typeof crypto === "undefined" || !crypto.getRandomValues) {
    throw new Error("Secure random generation is unavailable.");
  }
  const suffix =
    typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : Array.from(crypto.getRandomValues(new Uint8Array(16)))
          .map((value) => value.toString(16).padStart(2, "0"))
          .join("");
  return `chat_${suffix}`;
}

export function canRetryAssistantMessage(
  message: ChatMessage,
  isChatBusy: boolean
): boolean {
  if (message.role !== "assistant" || isChatBusy) return false;
  if (!message.status || !RETRYABLE_ASSISTANT_STATUSES.has(message.status)) {
    return false;
  }
  return message.retryable !== false;
}