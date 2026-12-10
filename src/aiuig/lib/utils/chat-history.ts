import type { ChatMessage } from "@/types/message";
import type { ChatApiRequest } from "@/lib/schemas/chat-api.schema";
import { blocksToPlainText } from "@/core/schema";
import { USER_CANCELLED_MESSAGE } from "@/lib/chat-cancellation";

const MAX_HISTORY_MESSAGES = 20;
const MAX_MESSAGE_TEXT = 8_000;

/** Short assistant line when a turn failed; closes the turn for the model. */
export const ASSISTANT_ERROR_HISTORY_STUB =
  "پاسخ دستیار برای این پیام تولید نشد (خطا).";

function extractUserText(message: ChatMessage): string {
  return message.content.blocks
    .filter((b) => b.type === "text")
    .map((b) => (b.type === "text" ? b.content : ""))
    .join("\n")
    .trim();
}

function extractAssistantText(message: ChatMessage): string {
  return blocksToPlainText(message.content.blocks).trim();
}

function assistantHistoryContent(message: ChatMessage): string | null {
  if (message.status === "interrupted") {
    return ASSISTANT_ERROR_HISTORY_STUB;
  }

  const plain = extractAssistantText(message);
  if (plain) return plain.slice(0, MAX_MESSAGE_TEXT);

  if (message.status === "error") {
    return ASSISTANT_ERROR_HISTORY_STUB;
  }
  if (message.status === "cancelled") {
    return USER_CANCELLED_MESSAGE;
  }

  return null;
}

function toApiMessage(
  message: ChatMessage
): ChatApiRequest["messages"][number] | null {
  if (message.role === "user") {
    const content = extractUserText(message);
    if (!content) return null;
    return { role: "user", content: content.slice(0, MAX_MESSAGE_TEXT) };
  }

  const content = assistantHistoryContent(message);
  if (!content) return null;
  return { role: "assistant", content };
}

/** Plain-text history for the API (untrusted; server re-applies system prompt). */
export function buildChatApiHistory(
  messages: ChatMessage[],
  maxMessages = MAX_HISTORY_MESSAGES
): ChatApiRequest["messages"] {
  const eligible = messages.filter(
    (message) =>
      message.status !== "pending" && message.status !== "streaming"
  );

  const recent = eligible.slice(-maxMessages);

  return recent
    .map((message) => toApiMessage(message))
    .filter((m): m is ChatApiRequest["messages"][number] => m !== null);
}

/** Ensures stream payload ends with the user text for the active request. */
export function finalizeChatApiRequestMessages(
  history: ChatApiRequest["messages"],
  latestUserMessage: string
): ChatApiRequest["messages"] {
  const content = latestUserMessage.trim().slice(0, MAX_MESSAGE_TEXT);
  if (!content) return history;

  const last = history.at(-1);
  if (last?.role === "user" && last.content === content) {
    return history;
  }
  if (last?.role === "user") {
    return [...history.slice(0, -1), { role: "user", content }];
  }
  return [...history, { role: "user", content }];
}