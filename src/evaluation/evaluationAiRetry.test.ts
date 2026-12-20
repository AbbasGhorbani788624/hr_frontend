import { describe, expect, it } from "vitest";
import type { EvaluationAssignmentAiMessage } from "./api";
import { EVALUATION_ASSIGNMENT_AI_PROVIDER_ERROR_USER_MESSAGE } from "./evaluationAiProviderError";
import {
  canPosterRetryProviderErrorForAiMessage,
  canRetryEvaluationAiAssistantMessage,
  resolveProviderErrorHumanSender,
} from "./evaluationAiRetry";

const aiError = (
  overrides: Partial<EvaluationAssignmentAiMessage> = {},
): EvaluationAssignmentAiMessage => ({
  id: "ai-1",
  conversationId: "c1",
  senderRole: "AI",
  senderUserId: null,
  senderName: "هوش مصنوعی",
  content: EVALUATION_ASSIGNMENT_AI_PROVIDER_ERROR_USER_MESSAGE,
  humanMessageId: "human-1",
  createdAt: new Date().toISOString(),
  ...overrides,
});

const humanMessage = (
  overrides: Partial<EvaluationAssignmentAiMessage> = {},
): EvaluationAssignmentAiMessage => ({
  id: "human-1",
  conversationId: "c1",
  senderRole: "EVALUATEE",
  senderUserId: "u1",
  senderName: "علی",
  content: "سلام",
  createdAt: new Date().toISOString(),
  ...overrides,
});

describe("resolveProviderErrorHumanSender", () => {
  it("uses API enrichment when human timeline row is hidden", () => {
    const sender = resolveProviderErrorHumanSender(
      aiError({
        providerErrorForRole: "EVALUATEE",
        providerErrorForSenderName: "علی",
      }),
      [],
    );
    expect(sender?.role).toBe("EVALUATEE");
    expect(sender?.name).toBe("علی");
  });
});

describe("canRetryEvaluationAiAssistantMessage", () => {
  it("allows retry only for the poster who sent the human message", () => {
    const messages = [humanMessage(), aiError()];
    expect(
      canRetryEvaluationAiAssistantMessage(aiError(), messages, false, "EVALUATEE"),
    ).toBe(true);
    expect(
      canRetryEvaluationAiAssistantMessage(aiError(), messages, false, "EVALUATOR"),
    ).toBe(false);
  });

  it("uses enriched role when human row is missing from timeline", () => {
    expect(
      canPosterRetryProviderErrorForAiMessage(
        "EVALUATEE",
        aiError({
          providerErrorForRole: "EVALUATEE",
          providerErrorForSenderName: "علی",
        }),
        [],
      ),
    ).toBe(true);
    expect(
      canPosterRetryProviderErrorForAiMessage(
        "EVALUATOR",
        aiError({
          providerErrorForRole: "EVALUATEE",
        }),
        [],
      ),
    ).toBe(false);
  });
});