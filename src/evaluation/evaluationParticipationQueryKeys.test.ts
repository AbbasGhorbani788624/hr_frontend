import { describe, expect, it, vi } from "vitest";
import {
  invalidateParticipationAfterAssignmentProgress,
  invalidateParticipationGoalsCartable,
  invalidateParticipationWorkbench,
  participationAdminGoalApprovalsQueryKey,
  participationHubFinalResultKey,
  participationWorkbenchQueryKey,
} from "./evaluationParticipationQueryKeys";

describe("participationWorkbenchQueryKey", () => {
  it("matches hook query key shape", () => {
    expect(participationWorkbenchQueryKey("co-1")).toEqual([
      "evaluation",
      "co-1",
      "participation-workbench",
    ]);
  });
});

describe("invalidateParticipationWorkbench", () => {
  it("no-ops without companyId", async () => {
    const invalidateQueries = vi.fn();
    await invalidateParticipationWorkbench(
      { invalidateQueries } as never,
      "",
    );
    expect(invalidateQueries).not.toHaveBeenCalled();
  });

  it("invalidates workbench only", async () => {
    const invalidateQueries = vi.fn().mockResolvedValue(undefined);
    await invalidateParticipationWorkbench(
      { invalidateQueries } as never,
      "co-1",
    );
    expect(invalidateQueries).toHaveBeenCalledTimes(1);
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: participationWorkbenchQueryKey("co-1"),
    });
  });
});

describe("invalidateParticipationGoalsCartable", () => {
  it("invalidates workbench and admin goal approvals", async () => {
    const invalidateQueries = vi.fn().mockResolvedValue(undefined);
    await invalidateParticipationGoalsCartable(
      { invalidateQueries } as never,
      "co-1",
    );
    expect(invalidateQueries).toHaveBeenCalledTimes(2);
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: participationWorkbenchQueryKey("co-1"),
    });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: participationAdminGoalApprovalsQueryKey("co-1"),
    });
  });
});

describe("invalidateParticipationAfterAssignmentProgress", () => {
  it("invalidates workbench and hub result keys for result scope", async () => {
    const invalidateQueries = vi.fn().mockResolvedValue(undefined);
    await invalidateParticipationAfterAssignmentProgress(
      { invalidateQueries } as never,
      "co-1",
      "as-1",
      "result",
    );
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: participationWorkbenchQueryKey("co-1"),
    });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: participationHubFinalResultKey("co-1", "as-1"),
    });
  });
});