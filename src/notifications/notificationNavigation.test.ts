import { describe, expect, it } from "vitest";
import { resolveNotificationPath } from "./notificationNavigation";

describe("resolveNotificationPath", () => {
  it("routes aggregated admin goals queue to participation admin cartable", () => {
    expect(
      resolveNotificationPath({
        referenceType: "EVALUATION_ADMIN_GOALS_APPROVAL_QUEUE",
        referenceId: "company-uuid",
        notificationType: "EVALUATION_GOALS_ADMIN_APPROVAL_PENDING",
      }),
    ).toBe("/evaluation/participation?view=admin&adminGoals=1");
  });
});