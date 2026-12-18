import {
  Building2,
  ClipboardCheck,
  GitBranch,
  Home,
  LayoutDashboard,
  Inbox,
  ShieldCheck,
  Sparkles,
  Target,
  UserPlus,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { hasAnyPermission } from "./permissionCodes";

/**
 * Tenant sidebar config. Platform (`platformNavGroups`) is unchanged for SUPER_ADMIN.
 * Route `/competencies` remains in the app; bank item is deferred and omitted here.
 */

export type NavItemConfig = {
  id: string;
  label: string;
  to: string;
  icon: LucideIcon;
  /** Any one of these permissions is enough; empty = always when group is shown */
  requiredPermissions?: readonly string[];
  /** Evaluation admin remains COMPANY_ADMIN-only at API level */
  companyAdminOnly?: boolean;
};

export type NavGroupConfig = {
  id: string;
  label?: string;
  items: NavItemConfig[];
};

export const platformNavGroups: NavGroupConfig[] = [
  {
    id: "platform",
    items: [
      {
        id: "admin-dashboard",
        label: "داشبورد سامانه",
        icon: LayoutDashboard,
        to: "/admin/dashboard",
      },
      {
        id: "admin-profile",
        label: "حساب کاربری",
        icon: UserRound,
        to: "/admin/profile",
      },
      {
        id: "admin-companies",
        label: "مدیریت شرکت‌ها",
        icon: Building2,
        to: "/admin/companies",
      },
      {
        id: "admin-users",
        label: "مدیریت کاربران",
        icon: UserPlus,
        to: "/admin/users",
      },
      {
        id: "admin-audit",
        label: "گزارش عملیات مدیریتی",
        icon: ClipboardCheck,
        to: "/admin/audit-logs",
      },
      {
        id: "admin-security",
        label: "امنیت حساب",
        icon: ShieldCheck,
        to: "/admin/security",
      },
    ],
  },
];

export const tenantNavGroups: NavGroupConfig[] = [
  {
    id: "tenant-setup",
    items: [
      {
        id: "tenant-home",
        label: "خانه",
        icon: Home,
        to: "/home",
        companyAdminOnly: true,
      },
    ],
  },
  {
    id: "tenant-org",
    label: "سازمان",
    items: [
      {
        id: "structure",
        label: "ساختار سازمانی",
        icon: GitBranch,
        to: "/structure",
        requiredPermissions: ["departments.read", "positions.read", "jobs.read"],
      },
      {
        id: "expectations",
        label: "عملکرد و شایستگی",
        icon: Target,
        to: "/expectations",
        requiredPermissions: [
          "goals.definitions.read",
          "competency.effective.read",
        ],
      },
      {
        id: "people",
        label: "کارکنان",
        icon: UserPlus,
        to: "/people",
        requiredPermissions: ["employees.read"],
      },
    ],
  },
  {
    id: "tenant-eval",
    items: [
      {
        id: "evaluation",
        label: "ارزیابی",
        icon: ClipboardCheck,
        to: "/evaluation",
        companyAdminOnly: true,
      },
    ],
  },
  {
    id: "tenant-settings",
    items: [
      {
        id: "custom-roles",
        label: "نقش‌ها و مجوزها",
        icon: ShieldCheck,
        to: "/settings/custom-roles",
        companyAdminOnly: true,
      },
    ],
  },
];

export const personalNavItems: NavItemConfig[] = [
  {
    id: "evaluation-participation",
    label: "کارتابل ارزیابی",
    icon: Inbox,
    to: "/evaluation/participation",
  },
  {
    id: "ai-studio",
    label: "AI Studio",
    icon: Sparkles,
    to: "/ai-studio",
  },
  {
    id: "profile",
    label: "پروفایل من",
    icon: UserRound,
    to: "/profile",
  },
];

export function filterTenantNavItems(
  groups: NavGroupConfig[],
  granted: ReadonlySet<string>,
  isCompanyAdmin: boolean,
): NavItemConfig[] {
  const items: NavItemConfig[] = [];

  for (const group of groups) {
    for (const item of group.items) {
      if (item.companyAdminOnly && !isCompanyAdmin) {
        continue;
      }
      const required = item.requiredPermissions ?? [];
      if (required.length > 0 && !hasAnyPermission(granted, required)) {
        continue;
      }
      items.push(item);
    }
  }

  return items;
}

export function flattenPlatformNav(): NavItemConfig[] {
  return platformNavGroups.flatMap((group) => group.items);
}