export type PermissionCatalogItem = {
  code: string;
  module: string;
  action: string;
  description: string;
  assignableToCustomRoles: boolean;
  systemManaged?: boolean;
};

/** Options shown in custom-role create/edit forms (backend assignable list). */
export function selectablePermissionsForCustomRole(
  catalog: PermissionCatalogItem[],
): PermissionCatalogItem[] {
  return catalog.filter((item) => item.assignableToCustomRoles);
}

export function systemManagedPermissions(
  catalog: PermissionCatalogItem[],
): PermissionCatalogItem[] {
  return catalog.filter((item) => item.systemManaged);
}

/** When saving a role, drop legacy system-managed codes the backend no longer allows. */
export function sanitizeRolePermissionCodes(
  selected: string[],
  catalog: PermissionCatalogItem[],
): string[] {
  const allowed = new Set(
    catalog.filter((item) => item.assignableToCustomRoles).map((item) => item.code),
  );
  return [...new Set(selected)].filter((code) => allowed.has(code));
}

export function legacyForbiddenCodesOnRole(
  rolePermissionCodes: string[],
  catalog: PermissionCatalogItem[],
): string[] {
  const assignable = new Set(
    catalog.filter((item) => item.assignableToCustomRoles).map((item) => item.code),
  );
  return rolePermissionCodes.filter((code) => !assignable.has(code));
}