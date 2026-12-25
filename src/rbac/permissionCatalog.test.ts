import { describe, expect, it } from "vitest";
import type { PermissionCatalogItem } from "./permissionCatalog";
import {
  legacyForbiddenCodesOnRole,
  sanitizeRolePermissionCodes,
  selectablePermissionsForCustomRole,
  systemManagedPermissions,
} from "./permissionCatalog";

const sampleCatalog: PermissionCatalogItem[] = [
  {
    code: "departments.read",
    module: "departments",
    action: "read",
    description: "مشاهده واحدها",
    assignableToCustomRoles: true,
  },
  {
    code: "evaluation.cycles.write",
    module: "evaluation",
    action: "cycles.write",
    description: "مدیریت دوره‌های مدیریت عملکرد",
    assignableToCustomRoles: false,
    systemManaged: true,
  },
];

describe("permissionCatalog helpers", () => {
  it("excludes evaluation permissions from selectable options", () => {
    const selectable = selectablePermissionsForCustomRole(sampleCatalog);
    expect(selectable.map((item) => item.code)).toEqual(["departments.read"]);
  });

  it("lists system-managed evaluation permissions for display only", () => {
    const managed = systemManagedPermissions(sampleCatalog);
    expect(managed).toHaveLength(1);
    expect(managed[0]?.code).toBe("evaluation.cycles.write");
  });

  it("sanitizes legacy forbidden codes when saving a role", () => {
    const sanitized = sanitizeRolePermissionCodes(
      ["departments.read", "evaluation.cycles.write"],
      sampleCatalog,
    );
    expect(sanitized).toEqual(["departments.read"]);
  });

  it("detects legacy forbidden codes on an existing role", () => {
    expect(
      legacyForbiddenCodesOnRole(
        ["departments.read", "evaluation.assignments.read"],
        sampleCatalog,
      ),
    ).toEqual(["evaluation.assignments.read"]);
  });
});