import { useMemo } from "react";
import { useAuth } from "../auth/auth-context";
import { hasEmployeeProfile } from "../auth/authEmployee";
import { useCompany } from "../company/CompanyContext";
import type { SidebarItemData } from "../components/dashboard/SidebarItem";
import {
  filterTenantNavItems,
  flattenPlatformNav,
  personalNavItems,
  tenantNavGroups,
  type NavItemConfig,
} from "./navigationConfig";
import { useEffectivePermissions } from "./useEffectivePermissions";

export function useNavigationItems(): {
  items: SidebarItemData[];
  customRolePermissionsPending: boolean;
} {
  const { user, hasAnyRole } = useAuth();
  const { companyId, isCompanyAdmin } = useCompany();
  const isSuperAdmin = hasAnyRole(["SUPER_ADMIN"]);
  const showEmployeeProfile = hasEmployeeProfile(user);

  const tenantCompanyId = useMemo(() => {
    if (isCompanyAdmin && companyId) {
      return companyId;
    }
    return user?.employee?.companyId ?? companyId;
  }, [companyId, isCompanyAdmin, user?.employee?.companyId]);

  const { granted, isCompanyAdmin: adminForTenant, customRolePermissionsPending } =
    useEffectivePermissions(tenantCompanyId);

  return useMemo(() => {
    const toSidebar = (items: NavItemConfig[]): SidebarItemData[] =>
      items.map((item) => ({
        id: item.id,
        label: item.label,
        icon: item.icon,
        to: item.to,
      }));

    if (isSuperAdmin) {
      const platform = toSidebar(flattenPlatformNav());
      const personal = showEmployeeProfile
        ? toSidebar(personalNavItems)
        : [];
      return {
        items: [...platform, ...personal],
        customRolePermissionsPending: false,
      };
    }

    const tenantNav = filterTenantNavItems(
      tenantNavGroups,
      granted,
      adminForTenant || isCompanyAdmin,
      showEmployeeProfile,
    );

    return {
      items: toSidebar(tenantNav),
      customRolePermissionsPending,
    };
  }, [
    adminForTenant,
    customRolePermissionsPending,
    granted,
    isCompanyAdmin,
    isSuperAdmin,
    showEmployeeProfile,
  ]);
}