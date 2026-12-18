import { describe, expect, it } from "vitest";
import type { EvaluationDepartment, EvaluationEmployee } from "./api";
import {
  filterTopDownReviewerOptions,
  shouldShowBottomUpAllEvaluateUnitManagerOption,
} from "./topDownScopeEmployees";

describe("shouldShowBottomUpAllEvaluateUnitManagerOption", () => {
  const departments: EvaluationDepartment[] = [
    {
      id: "dept-hr",
      name: "منابع انسانی",
      parentId: null,
      managerPositionId: "pos-mgr",
      resolvedManager: {
        status: "ASSIGNED",
        managerEmployee: {
          id: "e-manager",
          employeeCode: "1",
          firstName: "مدیر",
          lastName: "واحد",
        },
      },
      isSalesUnit: false,
    },
  ];

  it("hides option when only a non-manager employee is in scope", () => {
    expect(
      shouldShowBottomUpAllEvaluateUnitManagerOption(
        [],
        ["e-staff"],
        departments,
      ),
    ).toBe(false);
  });

  it("shows option when unit manager is individually selected", () => {
    expect(
      shouldShowBottomUpAllEvaluateUnitManagerOption(
        [],
        ["e-manager"],
        departments,
      ),
    ).toBe(true);
  });
});

describe("filterTopDownReviewerOptions", () => {
  it("limits local options to managers above in same unit", () => {
    const departments: EvaluationDepartment[] = [
      {
        id: "dept-1",
        name: "فروش",
        parentId: null,
        managerPositionId: null,
        resolvedManager: null,
        isSalesUnit: false,
      },
    ];
    const evaluatee: EvaluationEmployee = {
      id: "e-evaluatee",
      employeeCode: "100",
      employmentStatus: "ACTIVE",
      person: { firstName: "کارمند", lastName: "الف" },
      orgContext: {
        workDepartmentName: "فروش",
        positionTitle: "کارشناس",
        directManagerEmployeeId: "e-manager",
        directManagerName: "مدیر",
        directManagerReason: null,
      },
    };
    const manager: EvaluationEmployee = {
      id: "e-manager",
      employeeCode: "101",
      employmentStatus: "ACTIVE",
      person: { firstName: "مدیر", lastName: "مستقیم" },
      orgContext: {
        workDepartmentName: "فروش",
        positionTitle: "سرپرست",
        directManagerEmployeeId: null,
        directManagerName: null,
        directManagerReason: null,
      },
    };
    const peer: EvaluationEmployee = {
      id: "e-peer",
      employeeCode: "102",
      employmentStatus: "ACTIVE",
      person: { firstName: "همکار", lastName: "ب" },
      orgContext: {
        workDepartmentName: "فروش",
        positionTitle: "کارشناس",
        directManagerEmployeeId: "e-manager",
        directManagerName: "مدیر",
        directManagerReason: null,
      },
    };
    const options = filterTopDownReviewerOptions(
      [evaluatee, manager, peer],
      evaluatee,
      departments,
      false,
      [],
      [],
    );
    const ids = new Set(options.map((item) => item.id));
    expect(ids.has("e-manager")).toBe(true);
    expect(ids.has("e-peer")).toBe(false);
    expect(ids.has("e-evaluatee")).toBe(false);
  });
});