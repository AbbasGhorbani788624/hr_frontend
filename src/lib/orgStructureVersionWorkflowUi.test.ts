import { describe, expect, it } from "vitest";
import {
  canEnableActivateAction,
  canEnablePublishAction,
  isPreflightCheckboxDisabled,
} from "./orgStructureVersionWorkflowUi";

describe("orgStructureVersionWorkflowUi", () => {
  it("disables publish when preflight failed or loading", () => {
    expect(
      canEnablePublishAction({
        versionStatus: "APPROVED",
        preflightLoading: true,
        preflightSuccess: false,
        preflightError: false,
        hasBlockingConflicts: false,
        publishConfirm: true,
        publishPending: false,
      }),
    ).toBe(false);

    expect(
      canEnablePublishAction({
        versionStatus: "APPROVED",
        preflightLoading: false,
        preflightSuccess: false,
        preflightError: true,
        hasBlockingConflicts: false,
        publishConfirm: true,
        publishPending: false,
      }),
    ).toBe(false);
  });

  it("enables publish only after successful preflight without blocks", () => {
    expect(
      canEnablePublishAction({
        versionStatus: "APPROVED",
        preflightLoading: false,
        preflightSuccess: true,
        preflightError: false,
        hasBlockingConflicts: false,
        publishConfirm: true,
        publishPending: false,
      }),
    ).toBe(true);
  });

  it("treats undefined preflight success as disabled (no stale enable)", () => {
    expect(
      canEnablePublishAction({
        versionStatus: "APPROVED",
        preflightLoading: false,
        preflightSuccess: false,
        preflightError: false,
        hasBlockingConflicts: false,
        publishConfirm: true,
        publishPending: false,
      }),
    ).toBe(false);
  });

  it("disables activate checkbox when preflight not successful", () => {
    expect(
      isPreflightCheckboxDisabled({
        preflightLoading: false,
        preflightError: true,
        preflightSuccess: false,
        hasBlockingConflicts: false,
      }),
    ).toBe(true);
  });

  it("enables activate action when preflight ok and confirmed", () => {
    expect(
      canEnableActivateAction({
        preflightLoading: false,
        preflightSuccess: true,
        preflightError: false,
        hasBlockingConflicts: false,
        activateConfirm: true,
        activatePending: false,
      }),
    ).toBe(true);
  });
});