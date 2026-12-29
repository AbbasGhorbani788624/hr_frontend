import { describe, expect, it } from "vitest";
import {
  primaryWorkflowActionLabel,
  resolvePrimaryWorkflowAction,
  workflowStepperActiveIndex,
  canEnableApproveAndPublishAction,
} from "./versionWorkflowUx";

describe("versionWorkflowUx", () => {
  it("marks operational version at last step", () => {
    expect(
      workflowStepperActiveIndex({ status: "SUPERSEDED", isOperationalForCompany: true }),
    ).toBe(3);
  });

  it("resolves approve-and-publish for proposed when both caps", () => {
    expect(
      resolvePrimaryWorkflowAction(
        { status: "PROPOSED", isOperationalForCompany: false },
        { canApprove: true, canPublish: true, canActivate: true },
      ),
    ).toBe("approve-and-publish");
  });

  it("resolves publish-only for approved", () => {
    expect(
      resolvePrimaryWorkflowAction(
        { status: "APPROVED", isOperationalForCompany: false },
        { canApprove: false, canPublish: true, canActivate: false },
      ),
    ).toBe("publish-only");
  });

  it("returns no activate for current operational version", () => {
    expect(
      resolvePrimaryWorkflowAction(
        { status: "PUBLISHED", isOperationalForCompany: true },
        { canApprove: false, canPublish: false, canActivate: true },
      ),
    ).toBe(null);
  });

  it("labels primary actions in Persian", () => {
    expect(primaryWorkflowActionLabel("approve-and-publish")).toBe("تأیید و انتشار نسخه");
    expect(primaryWorkflowActionLabel("activate")).toBe("عملیاتی‌سازی نسخه");
  });

  it("gates approve-and-publish on decree and confirm", () => {
    expect(
      canEnableApproveAndPublishAction({
        effectiveFrom: "2026-01-01",
        approveDateInFuture: false,
        finalConfirm: true,
        pending: false,
      }),
    ).toBe(true);
    expect(
      canEnableApproveAndPublishAction({
        effectiveFrom: "2026-01-01",
        approveDateInFuture: true,
        finalConfirm: true,
        pending: false,
      }),
    ).toBe(false);
  });
});