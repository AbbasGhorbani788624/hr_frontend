import {
  adaptChatApiResponse,
  adaptMockBlocks,
} from "@/lib/adapters/chat-response.adapter";
import type { GenerativeUIResponse } from "@/core/schema";
import type { EvaluationAssignmentAiMessage } from "./api";

export function resolveEvaluationGenerativeUiResponse(
  message: Pick<EvaluationAssignmentAiMessage, "id" | "responseBlocks" | "aiResponse">,
): GenerativeUIResponse | null {
  if (message.aiResponse) {
    const adapted = adaptChatApiResponse(message.aiResponse);
    if (adapted.success) {
      return adapted.data.response;
    }
  }

  const stored = message.responseBlocks;
  if (!stored) {
    return null;
  }

  if (Array.isArray(stored)) {
    const adapted = adaptMockBlocks(message.id, stored);
    return adapted.success ? adapted.data.response : null;
  }

  if (typeof stored === "object" && stored !== null) {
    const record = stored as Record<string, unknown>;
    if (record.wireMessage) {
      const adapted = adaptChatApiResponse(record.wireMessage);
      return adapted.success ? adapted.data.response : null;
    }
    if (Array.isArray(record.legacyBlocks)) {
      const adapted = adaptMockBlocks(message.id, record.legacyBlocks);
      return adapted.success ? adapted.data.response : null;
    }
  }

  return null;
}