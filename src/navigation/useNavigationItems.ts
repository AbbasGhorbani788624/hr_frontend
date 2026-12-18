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
      const platform = flattenPlatformNav().map((item) => ({
        id: item.id,
        label: item.label,
        icon: item.icon,
        to: item.to,
      }));
      const personal = showEmployeeProfile
        ? toSidebar(
            personalNavItems.filter((item) =>
              ["evaluation-participation", "profile"].includes(item.id),
            ),
          )
        : [];
      return {
        items: [
          ...platform.slice(0, 2),
          ...personal,
          ...platform.slice(2),
        ],
        customRolePermissionsPending: false,
      };
    }

    const tenantNav = filterTenantNavItems(
      tenantNavGroups,
      granted,
      adminForTenant || isCompanyAdmin,
    );
    const tenantSidebar = toSidebar(tenantNav);

    const personal = toSidebar(
      personalNavItems.filter((item) => {
        if (item.id === "profile" || item.id === "evaluation-participation") {
          return showEmployeeProfile;
        }
        return true;
      }),
    );

    if (tenantSidebar.length === 0 && personal.length > 0) {
      return { items: personal, customRolePermissionsPending };
    }

    const merged = [
      ...tenantSidebar,
      ...personal.filter((p) => !tenantSidebar.some((t) => t.id === p.id)),
    ];

    return {
      items: merged,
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