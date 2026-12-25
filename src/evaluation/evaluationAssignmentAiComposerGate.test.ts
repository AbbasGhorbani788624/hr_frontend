import { describe, expect, it } from "vitest";
import {
  formatAssignmentAiFormResponseForDisplay,
  isAssignmentAiFormResponseContent,
  resolveAssignmentAiComposerAccess,
} from "./evaluationAssignmentAiComposerGate";

describe("evaluationAssignmentAiComposerGate", () => {
  it("allows posting when poster has a role (chat is optional)", () => {
    expect(
      resolveAssignmentAiComposerAccess({ posterRole: "EVALUATEE" }),
    ).toEqual({ canPost: true });
    expect(
      resolveAssignmentAiComposerAccess({ posterRole: "EVALUATOR" }),
    ).toEqual({ canPost: true });
    expect(
      resolveAssignmentAiComposerAccess({ posterRole: null }),
    ).toEqual({ canPost: false });
  });

  it("formats form reply for display without field ids", () => {
    const raw = `پاسخ‌های فرم «خودارزیابی» را برای ادامهٔ گفت‌وگو در نظر بگیر:
- هدف اول (a35e0d8d-6e0b-4770-bba8-3900880e65d3): "1"
- توضیحات تکمیلی (اختیاری) (self_assessment_supplementary_note): ""`;
    const shown = formatAssignmentAiFormResponseForDisplay(raw);
    expect(shown).toContain("هدف اول: 1");
    expect(shown).not.toContain("a35e0d8d");
    expect(shown).not.toContain("self_assessment_supplementary_note");
  });

  it("detects structured form reply content", () => {
    expect(
      isAssignmentAiFormResponseContent(
        'پاسخ‌های فرم «فرم» را برای ادامهٔ گفت‌وگو در نظر بگیر:\n- x: 1',
      ),
    ).toBe(true);
  });
});