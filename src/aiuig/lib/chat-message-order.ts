import type { ChatMessage } from "@/types/message";

const STREAMING_ASSISTANT_STATUSES = new Set<
  NonNullable<ChatMessage["status"]>
>(["pending", "streaming"]);

export function isConversationTurnOrderValid(messages: ChatMessage[]): boolean {
  if (messages.length === 0) return true;
  if (messages[0]?.role !== "user") return false;

  for (let index = 0; index < messages.length; index += 1) {
    const expectedRole = index % 2 === 0 ? "user" : "assistant";
    if (messages[index]?.role !== expectedRole) return false;
  }
  return true;
}

export function canReceiveAssistantStreamUpdate(
  message: ChatMessage,
  assistantId: string
): boolean {
  if (message.id !== assistantId || message.role !== "assistant") return false;
  if (!message.status) return true;
  return STREAMING_ASSISTANT_STATUSES.has(message.status);
}

export function canReceiveAssistantTerminalUpdate(
  message: ChatMessage,
  assistantId: string
): boolean {
  if (message.id !== assistantId || message.role !== "assistant") return false;
  if (!message.status) return true;
  return STREAMING_ASSISTANT_STATUSES.has(message.status);
}

let requestGenerationCounter = 0;

export function nextRequestGeneration(): number {
  requestGenerationCounter += 1;
  return requestGenerationCounter;
}

export function isActiveRequestGeneration(
  generation: number,
  activeGeneration: number
): boolean {
  return generation === activeGeneration;
}

export function mapAssistantMessageUpdate(
  messages: ChatMessage[],
  assistantId: string,
  mode: "stream" | "terminal",
  map: (message: ChatMessage) => ChatMessage
): ChatMessage[] {
  return messages.map((message) => {
    const allowed =
      mode === "stream"
        ? canReceiveAssistantStreamUpdate(message, assistantId)
        : canReceiveAssistantTerminalUpdate(message, assistantId);
    if (!allowed) return message;
    return map(message);
  });
}