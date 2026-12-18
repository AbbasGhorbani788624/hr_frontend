import { useMemo } from "react";
import { useAuth } from "../auth/auth-context";
import { ASSIGNABLE_PERMISSION_CODES } from "./permissionCodes";

function isCompanyAdminForCompany(
  companyRoles: { companyId: string | null; role: { code: string } }[],
  companyId: string,
): boolean {
  return companyRoles.some(
    (row) =>
      row.companyId === companyId && row.role.code === "COMPANY_ADMIN",
  );
}

/**
 * Effective permission codes for navigation (client-side).
 * COMPANY_ADMIN → all assignable catalog codes.
 * Custom roles → requires backend effective-permissions API (not implemented yet).
 */
export function useEffectivePermissions(companyId: string | undefined) {
  const { user, hasAnyRole } = useAuth();
  const isSuperAdmin = hasAnyRole(["SUPER_ADMIN"]);

  return useMemo(() => {
    const granted = new Set<string>();

    if (!user || !companyId) {
      return {
        isSuperAdmin,
        isCompanyAdmin: false,
        granted,
        customRolePermissionsPending: false,
      };
    }

    const isCompanyAdmin = isCompanyAdminForCompany(
      user.companyRoles,
      companyId,
    );

    if (isCompanyAdmin) {
      for (const code of ASSIGNABLE_PERMISSION_CODES) {
        granted.add(code);
      }
    } else {
      const hasCustomCompanyRole = user.companyRoles.some(
        (row) =>
          row.companyId === companyId &&
          !["COMPANY_ADMIN", "EMPLOYEE", "SUPER_ADMIN"].includes(
            row.role.code,
          ),
      );
      return {
        isSuperAdmin,
        isCompanyAdmin: false,
        granted,
        customRolePermissionsPending: hasCustomCompanyRole,
      };
    }

    return {
      isSuperAdmin,
      isCompanyAdmin,
      granted,
      customRolePermissionsPending: false,
    };
  }, [companyId, isSuperAdmin, user]);
}