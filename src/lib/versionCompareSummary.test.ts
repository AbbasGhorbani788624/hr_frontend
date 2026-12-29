import { describe, expect, it } from "vitest";
import { summarizeVersionCompareForWorkflow } from "./versionCompareSummary";
import type { VersionCompareResult } from "../components/structure/versions/VersionDiffDisplay";

const emptyCollection = () => ({
  added: [],
  removed: [],
  changed: [],
  summary: { added: 0, removed: 0, changed: 0 },
});

const shell = (overrides: Partial<VersionCompareResult> = {}): VersionCompareResult => ({
  leftVersion: { versionNumber: 1, title: "قدیمی" },
  rightVersion: { versionNumber: 2, title: "جدید" },
  compareOrientation: { olderVersionNumber: 1, newerVersionNumber: 2, userLeftIsOlder: true },
  orgLevels: emptyCollection(),
  departments: emptyCollection(),
  positions: emptyCollection(),
  positionRelations: emptyCollection(),
  jobs: emptyCollection(),
  jobFamilies: emptyCollection(),
  jobLevels: emptyCollection(),
  positionJobLinks: emptyCollection(),
  ...overrides,
});

describe("summarizeVersionCompareForWorkflow", () => {
  it("builds Persian lines for added/removed/changed", () => {
    const result = summarizeVersionCompareForWorkflow(
      shell({
        departments: {
          ...emptyCollection(),
          summary: { added: 2, removed: 1, changed: 0 },
        },
        positions: {
          ...emptyCollection(),
          summary: { added: 0, removed: 0, changed: 3 },
        },
      }),
    );
    expect(result.hasChanges).toBe(true);
    expect(result.lines.some((l) => l.includes("۲") && l.includes("اضافه"))).toBe(true);
    expect(result.lines.some((l) => l.includes("حذف"))).toBe(true);
    expect(result.lines.some((l) => l.includes("تغییر"))).toBe(true);
  });

  it("returns no lines when identical", () => {
    const result = summarizeVersionCompareForWorkflow(shell());
    expect(result.hasChanges).toBe(false);
    expect(result.lines).toHaveLength(0);
  });
});