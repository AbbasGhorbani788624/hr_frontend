import { describe, expect, it } from "vitest";
import {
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

  it("detects structured form reply content", () => {
    expect(
      isAssignmentAiFormResponseContent(
        'پاسخ‌های فرم «فرم» را برای ادامهٔ گفت‌وگو در نظر بگیر:\n- x: 1',
      ),
    ).toBe(true);
  });
});