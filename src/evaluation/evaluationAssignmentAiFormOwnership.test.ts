import { describe, expect, it } from "vitest";
import type { EvaluationAssignmentAiMessage } from "./api";
import {
  canPosterCompleteAssignmentAiForm,
  resolveAssignmentAiFormOwnerRole,
} from "./evaluationAssignmentAiFormOwnership";

const formBlocks = {
  format: "generative_ui_v1",
  wireMessage: {
    blocks: [
      {
        type: "form",
        content: {
          title: "فرم",
          fields: [{ fieldType: "text", name: "x", label: "سؤال" }],
        },
        metadata: {
          evaluationForm: { ownerRole: "EVALUATOR" },
        },
      },
    ],
  },
} as EvaluationAssignmentAiMessage["responseBlocks"];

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
      responseBlocks: {
        format: "generative_ui_v1",
        wireMessage: {
          blocks: [
            {
              type: "form",
              content: {
                title: "فرم",
                fields: [{ fieldType: "text", name: "x", label: "سؤال" }],
              },
            },
          ],
        },
      },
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
});