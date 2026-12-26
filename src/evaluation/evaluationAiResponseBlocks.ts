import {
  adaptChatApiResponse,
  adaptMockBlocks,
} from "@/lib/adapters/chat-response.adapter";
import type { ContentBlock, GenerativeUIResponse } from "@/core/schema";
import type { EvaluationAssignmentAiMessage } from "./api";

/** بلوک‌های فنی نرمال‌ساز پاسخ AI — برای کاربر ارزیابی معنی ندارند. */
function isEvaluationHiddenTechnicalBlock(block: ContentBlock): boolean {
  if (block.type !== "generic") {
    return false;
  }
  if (block.sourceType === "normalization") {
    return true;
  }
  if (block.title === "فیلدهای بازیابی‌شده") {
    return true;
  }
  return Boolean(
    block.status === "recovered" &&
      block.diagnostics?.some(
        (diagnostic) => diagnostic.code === "UNKNOWN_FIELD_PRESERVED",
      ),
  );
}

function filterEvaluationChatTechnicalBlocks(
  response: GenerativeUIResponse,
): GenerativeUIResponse {
  const blocks = response.blocks.filter(
    (block) => !isEvaluationHiddenTechnicalBlock(block),
  );
  if (blocks.length === response.blocks.length) {
    return response;
  }
  return { ...response, blocks };
}

/** فرم AI در پیام؛ خودارزیابی با کارت معیارها تکمیل می‌شود. */
export function stripSelfAssessmentFormBlocksFromResponse(
  response: GenerativeUIResponse,
): GenerativeUIResponse {
  const blocks = response.blocks.filter((block) => block.type !== "form");
  if (blocks.length === response.blocks.length) {
    return response;
  }
  return { ...response, blocks };
}

function finalizeEvaluationGenerativeUi(
  response: GenerativeUIResponse | null,
): GenerativeUIResponse | null {
  if (!response?.blocks?.length) {
    return response;
  }
  return filterEvaluationChatTechnicalBlocks(response);
}

export function resolveEvaluationGenerativeUiResponse(
  message: Pick<EvaluationAssignmentAiMessage, "id" | "responseBlocks" | "aiResponse">,
): GenerativeUIResponse | null {
  if (message.aiResponse) {
    const adapted = adaptChatApiResponse(message.aiResponse);
    if (adapted.success) {
      return finalizeEvaluationGenerativeUi(adapted.data.response);
    }
  }

  const stored = message.responseBlocks;
  if (!stored) {
    return null;
  }

  if (Array.isArray(stored)) {
    const adapted = adaptMockBlocks(message.id, stored);
    return adapted.success
      ? finalizeEvaluationGenerativeUi(adapted.data.response)
      : null;
  }

  if (typeof stored === "object" && stored !== null) {
    const record = stored as Record<string, unknown>;
    if (record.wireMessage) {
      const adapted = adaptChatApiResponse(record.wireMessage);
      return adapted.success
        ? finalizeEvaluationGenerativeUi(adapted.data.response)
        : null;
    }
    if (Array.isArray(record.legacyBlocks)) {
      const adapted = adaptMockBlocks(message.id, record.legacyBlocks);
      return adapted.success
        ? finalizeEvaluationGenerativeUi(adapted.data.response)
        : null;
    }
  }

  return null;
}