import { describe, expect, it } from "vitest";
import { isWorkspaceTabReachable } from "../components/evaluation/evaluationAssignmentWorkspace";

describe("isWorkspaceTabReachable", () => {
  it("allows past phase tabs while assignment is active", () => {
    expect(isWorkspaceTabReachable("INITIAL", "DURING", false)).toBe(true);
    expect(isWorkspaceTabReachable("DURING", "FINAL", false)).toBe(true);
  });

  it("blocks future phase tabs", () => {
    expect(isWorkspaceTabReachable("DURING", "INITIAL", false)).toBe(false);
    expect(isWorkspaceTabReachable("END", "DURING", false)).toBe(false);
  });
});