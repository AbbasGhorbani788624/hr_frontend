import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EvaluationAiGenerativeUiContent } from "../components/evaluation/EvaluationAiGenerativeUiContent";
import type { EvaluationAssignmentAiMessage } from "./api";

describe("EvaluationAiGenerativeUiContent", () => {
  it("renders FormRenderer for a wireMessage form block in evaluation chat", async () => {
    const message: EvaluationAssignmentAiMessage = {
      id: "msg-1",
      conversationId: "conv-1",
      senderRole: "AI",
      senderUserId: null,
      senderName: null,
      content: "",
      humanMessageId: "human-1",
      createdAt: "2026-12-18T10:00:00.000Z",
      responseBlocks: {
        format: "generative_ui_v1",
        schemaVersion: "1.1",
        wireMessage: {
          schemaVersion: "1.1",
          messageId: "msg-1",
          requestId: "req-1",
          status: "complete",
          blocks: [
            {
              id: "form-1",
              type: "form",
              status: "complete",
              content: {
                title: "فرم تکمیل شواهد",
                description: "فیلدها را تکمیل کنید.",
                submitLabel: "ارسال پاسخ‌ها",
                fields: [
                  {
                    fieldType: "text",
                    name: "evidence_1",
                    label: "تعداد جلسات",
                    required: true,
                  },
                ],
              },
              metadata: {
                evaluationForm: {
                  recordId: "log-1",
                  phase: "mid_cycle",
                  formPurpose: "mid_cycle_evidence",
                  ownerRole: "EVALUATOR",
                },
              },
            },
          ],
          metadata: { createdAt: "2026-12-18T10:00:00.000Z" },
        },
        legacyBlocks: [],
      },
    };

    render(
      <EvaluationAiGenerativeUiContent
        message={message}
        allMessages={[message]}
        posterRole="EVALUATOR"
        onFormSubmitReply={async () => true}
      />,
    );

    expect(
      await screen.findByText("فرم تکمیل شواهد", {}, { timeout: 15_000 }),
    ).toBeInTheDocument();
    expect(await screen.findByLabelText(/تعداد جلسات/)).toBeInTheDocument();
    expect(
      await screen.findByRole("button", { name: "ارسال پاسخ‌ها" }),
    ).toBeInTheDocument();
  });
});