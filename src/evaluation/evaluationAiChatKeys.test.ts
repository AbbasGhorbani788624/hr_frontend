import { describe, expect, it } from "vitest";
import {
  buildSelfAssessmentFormRequestMessage,
  isSelfAssessmentFormRequestMessage,
  SELF_ASSESSMENT_FORM_REQUEST_PREFIX,
} from "./evaluationAiChatKeys";

describe("isSelfAssessmentFormRequestMessage", () => {
  it("detects internal form trigger prefix", () => {
    expect(
      isSelfAssessmentFormRequestMessage(
        buildSelfAssessmentFormRequestMessage(),
      ),
    ).toBe(true);
    expect(isSelfAssessmentFormRequestMessage("سلام")).toBe(false);
  });
});

describe("buildSelfAssessmentFormRequestMessage", () => {
  it("includes backend form prefix without note", () => {
    const message = buildSelfAssessmentFormRequestMessage();
    expect(message.startsWith(SELF_ASSESSMENT_FORM_REQUEST_PREFIX)).toBe(true);
  });

  it("appends optional user note", () => {
    const message = buildSelfAssessmentFormRequestMessage("تمرکز روی اهداف فنی");
    expect(message).toContain(SELF_ASSESSMENT_FORM_REQUEST_PREFIX);
    expect(message).toContain("تمرکز روی اهداف فنی");
  });
});