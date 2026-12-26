import { describe, expect, it } from "vitest";
import type { EvaluationAssignmentAiMessage } from "./api";
import {
  canPosterCompleteAssignmentAiForm,
  messageIsSelfAssessmentInitialAiForm,
  resolveAssignmentAiFormOwnerRole,
  shouldHideSelfAssessmentFormOnlyAiBubble,
  shouldSuppressSelfAssessmentAiFormBubble,
  SELF_ASSESSMENT_INITIAL_FORM_PURPOSE,
} from "./evaluationAssignmentAiFormOwnership";

/** Packed storage + wire envelope — same shape as EvaluationAiGenerativeUiContent.test.tsx */
function packedV11FormWireMessage(
  blockMetadata: Record<string, unknown> = {},
): EvaluationAssignmentAiMessage["responseBlocks"] {
  return {
    format: "generative_ui_v1",
    schemaVersion: "1.1",
    wireMessage: {
      schemaVersion: "1.1",
      messageId: "msg-fixture",
      requestId: "req-fixture",
      status: "complete",
      blocks: [
        {
          id: "form-1",
          type: "form",
          status: "complete",
          content: {
            title: "فرم",
            fields: [{ fieldType: "text", name: "x", label: "سؤال" }],
          },
          metadata: blockMetadata,
        },
      ],
      metadata: { createdAt: "2026-01-01T00:00:00.000Z" },
    },
  };
}

const formBlocks = packedV11FormWireMessage({
  evaluationForm: { ownerRole: "EVALUATOR" },
});

describe("evaluationAssignmentAiFormOwnership", () => {
  it("reads owner from stamped server metadata", () => {
    const ai: EvaluationAssignmentAiMessage = {
      id: "a1",
      conversationId: "c",
      senderRole: "AI",
      senderUserId: null,
      senderName: null,
      content: "",
      responseBlocks: formBlocks,
      humanMessageId: "h1",
      createdAt: "2026-01-01T00:00:00.000Z",
    };
    const human: EvaluationAssignmentAiMessage = {
      id: "h1",
      conversationId: "c",
      senderRole: "EVALUATEE",
      senderUserId: null,
      senderName: null,
      content: "hi",
      createdAt: "2026-01-01T00:00:00.000Z",
    };
    expect(resolveAssignmentAiFormOwnerRole(ai, [ai, human])).toBe(
      "EVALUATOR",
    );
    expect(canPosterCompleteAssignmentAiForm(ai, [ai, human], "EVALUATOR")).toBe(
      true,
    );
    expect(canPosterCompleteAssignmentAiForm(ai, [ai, human], "EVALUATEE")).toBe(
      false,
    );
  });

  it("falls back to humanMessageId sender when metadata is missing", () => {
    const ai: EvaluationAssignmentAiMessage = {
      id: "a1",
      conversationId: "c",
      senderRole: "AI",
      senderUserId: null,
      senderName: null,
      content: "",
      responseBlocks: packedV11FormWireMessage(),
      humanMessageId: "h1",
      createdAt: "2026-01-01T00:00:00.000Z",
    };
    const human: EvaluationAssignmentAiMessage = {
      id: "h1",
      conversationId: "c",
      senderRole: "EVALUATEE",
      senderUserId: null,
      senderName: null,
      content: "hi",
      createdAt: "2026-01-01T00:00:00.000Z",
    };
    expect(resolveAssignmentAiFormOwnerRole(ai, [ai, human])).toBe("EVALUATEE");
  });

  it("detects self-assessment initial wire forms", () => {
    const ai: EvaluationAssignmentAiMessage = {
      id: "sa-ai",
      conversationId: "c",
      senderRole: "AI",
      senderUserId: null,
      senderName: null,
      content: "",
      responseBlocks: {
        format: "generative_ui_v1",
        wireMessage: {
          blocks: [
            {
              type: "form",
              content: {
                title: "خودارزیابی",
                fields: [
                  {
                    fieldType: "text",
                    name: "self_assessment_supplementary_note",
                    label: "توضیحات",
                  },
                ],
              },
              metadata: {
                evaluationForm: {
                  formPurpose: SELF_ASSESSMENT_INITIAL_FORM_PURPOSE,
                  ownerRole: "EVALUATEE",
                },
              },
            },
          ],
        },
      },
      createdAt: "2026-01-01T00:00:00.000Z",
    };
    expect(messageIsSelfAssessmentInitialAiForm(ai)).toBe(true);
    expect(
      shouldSuppressSelfAssessmentAiFormBubble(ai, {
        suppressSelfAssessmentAiForm: false,
        posterRole: "EVALUATOR",
      }),
    ).toBe(true);
    expect(
      shouldHideSelfAssessmentFormOnlyAiBubble(ai, {
        suppressSelfAssessmentAiForm: false,
        posterRole: "EVALUATOR",
      }),
    ).toBe(true);
    expect(
      shouldSuppressSelfAssessmentAiFormBubble(ai, {
        suppressSelfAssessmentAiForm: false,
        posterRole: "EVALUATEE",
      }),
    ).toBe(false);
  });
});