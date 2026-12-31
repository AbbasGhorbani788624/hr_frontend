import { describe, expect, it } from "vitest";
import type { VersionCompareResult } from "../components/structure/versions/VersionDiffDisplay";
import {
  buildEntityOverview,
  buildPositionDisplayItems,
  computeCompareTotals,
  filterPositionItems,
  groupPositionsByDepartment,
  sectionWithMostChanges,
} from "./versionCompareAnalytics";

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

describe("versionCompareAnalytics", () => {
  it("computeCompareTotals sums collections and facet field changes", () => {
    const diff = shell({
      positions: {
        added: [],
        removed: [],
        changed: [
          {
            label: "مدیر — فناوری",
            fieldChanges: [
              { fieldLabel: "توضیحات", before: "a", after: "b" },
              { fieldLabel: "نوع پست", before: "X", after: "Y" },
            ],
          },
        ],
        summary: { added: 0, removed: 0, changed: 1 },
      },
      positionFacets: {
        byPosition: [
          {
            positionLabel: "مدیر",
            responsibility: {
              added: [{ title: "R1", facetLabel: "r" }],
              removed: [],
              fieldChanges: [],
            },
          },
        ],
        totals: {},
      },
    });
    const totals = computeCompareTotals(diff);
    expect(totals.changed).toBe(1);
    expect(totals.fieldChanges).toBe(2);
    expect(totals.added).toBe(1);
  });

  it("buildEntityOverview lists all entities including zero-diff rows", () => {
    const rows = buildEntityOverview(shell());
    expect(rows.length).toBeGreaterThan(10);
    expect(rows.every((r) => "hasDiff" in r)).toBe(true);
    expect(rows.find((r) => r.key === "positions")?.hasDiff).toBe(false);
  });

  it("groups positions by department and detects unit move bucket", () => {
    const items = buildPositionDisplayItems({
      ...emptyCollection(),
      changed: [
        {
          label: "کارشناس — واحد الف",
          fieldChanges: [
            {
              field: "departmentEntityId",
              fieldLabel: "واحد سازمانی",
              before: "dept-a",
              after: "dept-b",
            },
            { fieldLabel: "کد پست", before: null, after: "P-1" },
          ],
        },
      ],
      summary: { added: 0, removed: 0, changed: 1 },
    });
    expect(items[0]?.movedUnit).toBe(true);
    expect(items[0]?.departmentBucket).toBe("dept-b");
    const groups = groupPositionsByDepartment(items);
    expect(groups).toHaveLength(1);
    expect(groups[0]?.departmentName).toBe("dept-b");
  });

  it("filterPositionItems respects query and field label filters", () => {
    const items = buildPositionDisplayItems({
      ...emptyCollection(),
      added: [{ label: "نقش جدید — واحد مالی" }],
      summary: { added: 1, removed: 0, changed: 0 },
    });
    expect(
      filterPositionItems(items, {
        query: "مالی",
        changeKind: "all",
        fieldLabels: new Set(),
      }).length,
    ).toBe(1);
    expect(
      filterPositionItems(items, {
        query: "",
        changeKind: "changed",
        fieldLabels: new Set(),
      }).length,
    ).toBe(0);
  });

  it("sectionWithMostChanges picks entity with highest score", () => {
    const overview = buildEntityOverview(
      shell({
        departments: {
          ...emptyCollection(),
          summary: { added: 1, removed: 0, changed: 0 },
        },
        positions: {
          ...emptyCollection(),
          summary: { added: 0, removed: 0, changed: 5 },
        },
      }),
    );
    expect(sectionWithMostChanges(overview)).toBe("positions");
  });
});