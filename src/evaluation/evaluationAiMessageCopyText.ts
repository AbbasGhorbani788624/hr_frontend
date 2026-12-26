import { blocksToPlainText } from "@/core/utils/format-content";
import type { EvaluationAssignmentAiMessage } from "./api";
import { displayEvaluationAiMessageContent } from "./evaluationAiProviderError";
import { resolveEvaluationGenerativeUiResponse } from "./evaluationAiResponseBlocks";

/** متن ساده برای کلیپ‌بورد از پیام چت ارزیابی (متن خام + بلوک‌های generative UI). */
export function buildEvaluationAiMessageCopyText(
  message: Pick<
    EvaluationAssignmentAiMessage,
    "id" | "content" | "senderRole" | "responseBlocks" | "aiResponse"
  >,
): string {
  const display = displayEvaluationAiMessageContent(
    message.content,
    message.senderRole,
  )?.trim();

  const generative = resolveEvaluationGenerativeUiResponse(message);
  const fromBlocks =
    generative?.blocks?.length ?
      blocksToPlainText(generative.blocks).trim()
    : "";

  return [display, fromBlocks].filter(Boolean).join("\n\n");
}