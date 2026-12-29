import {
  Building2,
  ClipboardCheck,
  GitBranch,
  History,
  Home,
  LayoutDashboard,
  ListChecks,
  Inbox,
  ShieldCheck,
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
  /** Hidden unless user has an employee profile (کارتابل، پروفایل کارکنان) */
  employeeProfileOnly?: boolean;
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
      {
        id: "admin-profile",
        label: "حساب کاربری",
        icon: UserRound,
        to: "/admin/profile",
      },
    ],
  },
];

/**
 * ترتیب از بالا به پایین: روزمره → مدیریت دورهٔ ارزیابی → پایهٔ سازمان → حساب.
 */
export const tenantNavGroups: NavGroupConfig[] = [
  {
    id: "tenant-daily",
    items: [
      {
        id: "tenant-home",
        label: "خانه",
        icon: Home,
        to: "/home",
        companyAdminOnly: true,
      },
      {
        id: "evaluation-participation",
        label: "کارتابل ارزیابی",
        icon: Inbox,
        to: "/evaluation/participation",
        employeeProfileOnly: true,
      },
      {
        id: "evaluation-development-plan-actions",
        label: "اقدامات و توصیه‌های توسعه",
        icon: ListChecks,
        to: "/evaluation/participation/development-plan-actions",
        employeeProfileOnly: true,
      },
    ],
  },
  {
    id: "tenant-eval",
    items: [
      {
        id: "evaluation",
        label: "مدیریت عملکرد",
        icon: ClipboardCheck,
        to: "/evaluation",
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
        companyAdminOnly: true,
      },
      {
        id: "org-structure-versions",
        label: "نسخه‌های ساختار",
        icon: History,
        to: "/org-structure/versions",
        requiredPermissions: [
          "departments.read",
          "org_structure.version.approve",
          "org_structure.version.publish",
        ],
      },
      {
        id: "people",
        label: "کارکنان",
        icon: UserPlus,
        to: "/people",
        requiredPermissions: ["employees.read"],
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
    ],
  },
  {
    id: "tenant-account",
    items: [
      {
        id: "profile",
        label: "پروفایل",
        icon: UserRound,
        to: "/profile",
        employeeProfileOnly: true,
      },
    ],
  },
];

/** فقط برای سوپرادمین با پروفایل کارکن — پس از منوی سامانه */
export const personalNavItems: NavItemConfig[] = [
  {
    id: "evaluation-participation",
    label: "کارتابل ارزیابی",
    icon: Inbox,
    to: "/evaluation/participation",
    employeeProfileOnly: true,
  },
  {
    id: "evaluation-development-plan-actions",
    label: "اقدامات و توصیه‌های توسعه",
    icon: ListChecks,
    to: "/evaluation/participation/development-plan-actions",
    employeeProfileOnly: true,
  },
  {
    id: "profile",
    label: "پروفایل",
    icon: UserRound,
    to: "/profile",
    employeeProfileOnly: true,
  },
];

export function filterTenantNavItems(
  groups: NavGroupConfig[],
  granted: ReadonlySet<string>,
  isCompanyAdmin: boolean,
  showEmployeeProfile = true,
): NavItemConfig[] {
  const items: NavItemConfig[] = [];

  for (const group of groups) {
    for (const item of group.items) {
      if (item.employeeProfileOnly && !showEmployeeProfile) {
        continue;
      }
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