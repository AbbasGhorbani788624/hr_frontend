import { describe, expect, it } from "vitest";
import {
  buildAssignmentPhaseBoundaries,
  phaseForMessageCreatedAt,
} from "./evaluationAssignmentPhaseTimeline";

describe("evaluationAssignmentPhaseTimeline", () => {
  it("derives phase from opensAt without message migration", () => {
    const boundaries = buildAssignmentPhaseBoundaries({
      phases: [
        {
          phase: "INITIAL",
          opensAt: "2026-01-01T00:00:00.000Z",
          closesAt: "2026-02-01T00:00:00.000Z",
          status: "CLOSED",
        },
        {
          phase: "DURING",
          opensAt: "2026-02-01T00:00:00.000Z",
          closesAt: "2026-03-01T00:00:00.000Z",
          status: "ACTIVE",
        },
        {
          phase: "FINAL",
          opensAt: "2026-03-01T00:00:00.000Z",
          closesAt: "2026-04-01T00:00:00.000Z",
          status: "ACTIVE",
        },
      ],
    });
    expect(boundaries).toHaveLength(3);
    expect(
      phaseForMessageCreatedAt(boundaries, "2026-01-15T00:00:00.000Z"),
    ).toBe("INITIAL");
    expect(
      phaseForMessageCreatedAt(boundaries, "2026-02-15T00:00:00.000Z"),
    ).toBe("DURING");
    expect(
      phaseForMessageCreatedAt(boundaries, "2026-03-15T00:00:00.000Z"),
    ).toBe("FINAL");
  });
});