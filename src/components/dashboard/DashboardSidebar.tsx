import {
  LogOut,
  Menu,
  UserRound,
  UserPlus,
  Tags,
  GitBranch,
  Building2,
  LayoutDashboard,
  Target,
  Sparkles,
  ClipboardList,
  ShieldCheck,
} from "lucide-react";
import { useState, type SyntheticEvent } from "react";
import { useLocation, useNavigate } from "react-router";
import { useAuth } from "../../auth/auth-context";
import { hasEmployeeProfile } from "../../auth/authEmployee";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import { SidebarItem, type SidebarItemData } from "./SidebarItem";

const myProfileNavItem: SidebarItemData = {
  id: "profile",
  label: "پروفایل من",
  icon: UserRound,
  to: "/profile",
};

const aiStudioNavItem: SidebarItemData = {
  id: "ai-studio",
  label: "AI Studio",
  icon: Sparkles,
  to: "/ai-studio",
};

const evaluationParticipationNavItem: SidebarItemData = {
  id: "evaluation-participation",
  label: "کارتابل ارزیابی",
  icon: ClipboardList,
  to: "/evaluation/participation",
};

const companyAdminManagementItems: SidebarItemData[] = [
  {
    id: "structure",
    label: "ساختار سازمانی",
    icon: GitBranch,
    to: "/structure",
    requiredRoles: ["COMPANY_ADMIN"],
  },
  {
    id: "expectations",
    label: "عملکرد و شایستگی",
    icon: Target,
    to: "/expectations",
    requiredRoles: ["COMPANY_ADMIN"],
  },
  {
    id: "evaluation",
    label: "ارزیابی ۳۶۰°",
    icon: ClipboardList,
    to: "/evaluation",
    requiredRoles: ["COMPANY_ADMIN"],
  },
  {
    id: "evaluation-templates",
    label: "قالب‌های ارزیابی",
    icon: ClipboardList,
    to: "/evaluation/templates",
    requiredRoles: ["COMPANY_ADMIN"],
  },
  {
    id: "employees",
    label: "کارکنان",
    icon: UserPlus,
    to: "/employees",
    requiredRoles: ["COMPANY_ADMIN"],
  },
  {
    id: "competencies",
    label: "بانک شایستگی",
    icon: Tags,
    to: "/competencies",
    requiredRoles: ["COMPANY_ADMIN"],
  },
  {
    id: "custom-roles",
    label: "نقش‌ها و مجوزها",
    icon: ShieldCheck,
    to: "/settings/custom-roles",
    requiredRoles: ["COMPANY_ADMIN"],
  },
];

const employeeItems: SidebarItemData[] = [
  evaluationParticipationNavItem,
  aiStudioNavItem,
  myProfileNavItem,
];

const superAdminBaseItems: SidebarItemData[] = [
  {
    id: "admin-dashboard",
    label: "داشبورد سامانه",
    icon: LayoutDashboard,
    to: "/admin/dashboard",
    requiredRoles: ["SUPER_ADMIN"],
  },
  {
    id: "admin-profile",
    label: "حساب کاربری",
    icon: UserRound,
    to: "/admin/profile",
    requiredRoles: ["SUPER_ADMIN"],
  },
  {
    id: "company-admin",
    label: "مدیریت شرکت‌ها",
    icon: Building2,
    to: "/admin/companies",
    requiredRoles: ["SUPER_ADMIN"],
  },
  {
    id: "system-users",
    label: "مدیریت کاربران",
    icon: UserPlus,
    to: "/admin/users",
    requiredRoles: ["SUPER_ADMIN"],
  },
  {
    id: "admin-audit-logs",
    label: "گزارش عملیات مدیریتی",
    icon: ClipboardList,
    to: "/admin/audit-logs",
    requiredRoles: ["SUPER_ADMIN"],
  },
  {
    id: "admin-security",
    label: "امنیت حساب",
    icon: ShieldCheck,
    to: "/admin/security",
    requiredRoles: ["SUPER_ADMIN"],
  },
];

function isSidebarPathActive(pathname: string, to: string): boolean {
  if (to === "/profile") {
    return pathname === "/profile";
  }
  return pathname === to || pathname.startsWith(`${to}/`);
}

type DashboardSidebarProps = {
  isOpen: boolean;
  onToggle: () => void;
};

export function DashboardSidebar({ isOpen, onToggle }: DashboardSidebarProps) {
  const { hasAnyRole, logout, user } = useAuth();
  const isSuperAdmin = hasAnyRole(["SUPER_ADMIN"]);
  const isCompanyAdmin = hasAnyRole(["COMPANY_ADMIN"]);
  const showEmployeeProfile = hasEmployeeProfile(user);
  const location = useLocation();
  const navigate = useNavigate();
  const [expandedItem, setExpandedItem] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<{ label: string; top: number } | null>(
    null,
  );
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const navigationItems = isSuperAdmin
    ? showEmployeeProfile
      ? [
          superAdminBaseItems[0],
          superAdminBaseItems[1],
          evaluationParticipationNavItem,
          myProfileNavItem,
          superAdminBaseItems[2],
          superAdminBaseItems[3],
          superAdminBaseItems[4],
          superAdminBaseItems[5],
        ]
      : superAdminBaseItems
    : isCompanyAdmin
      ? [
          ...companyAdminManagementItems,
          ...(showEmployeeProfile ? [evaluationParticipationNavItem] : []),
          aiStudioNavItem,
          ...(showEmployeeProfile ? [myProfileNavItem] : []),
        ]
      : showEmployeeProfile
        ? employeeItems
        : [];

  const showTooltip = (
    label: string,
    event: SyntheticEvent<HTMLButtonElement>,
  ) => {
    const itemBounds = event.currentTarget.getBoundingClientRect();
    setTooltip({ label, top: itemBounds.top + itemBounds.height / 2 });
  };

  const confirmLogout = async () => {
    setIsLoggingOut(true);
    await logout();
    setIsLogoutModalOpen(false);
    setIsLoggingOut(false);
  };

  return (
    <>
      <Button
        type="button"
        className={`fixed inset-0 z-50 bg-text-primary/30 transition-opacity duration-200 ${
          isOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={onToggle}
        aria-label="بستن منو"
        tabIndex={isOpen ? 0 : -1}
      />
      <aside
        className="fixed right-0 top-0 z-60 flex h-dvh w-[var(--dashboard-sidebar-width)] flex-col border-l border-border bg-sidebar shadow-xl transition-[width] duration-200 ease-out"
        aria-label="منوی اصلی"
      >
        <div
          className={`flex h-[4.5rem] shrink-0 items-center border-b border-border ${isOpen ? "justify-start px-3" : "justify-center"}`}
        >
          <Button
            type="button"
            onClick={onToggle}
            className="flex size-9 items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-primary-light hover:text-primary focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer"
            aria-label="باز و بسته کردن منو"
            aria-expanded={isOpen}
          >
            <Menu className="size-5" aria-hidden="true" />
          </Button>
        </div>
        <nav
          className={`min-h-0 flex-1 space-y-4 overflow-x-hidden overflow-y-auto ${isOpen ? "p-3" : "px-3 py-3"} scrollbar-hide`}
          aria-label="ناوبری اصلی"
        >
          {navigationItems.map((item) => (
            <SidebarItem
              key={item.id}
              item={item}
              isActive={
                item.to ? isSidebarPathActive(location.pathname, item.to) : false
              }
              isExpanded={expandedItem === item.id}
              isCollapsed={!isOpen}
              onClick={() => {
                if (item.to) {
                  navigate(item.to);
                }
              }}
              onExpand={() =>
                setExpandedItem((currentItem) =>
                  currentItem === item.id ? null : item.id,
                )
              }
              onTooltipShow={showTooltip}
              onTooltipHide={() => setTooltip(null)}
            />
          ))}
        </nav>
        <div className="shrink-0 border-t border-border p-3">
          <Button
            type="button"
            onClick={() => setIsLogoutModalOpen(true)}
            className={`flex h-10 w-full items-center rounded-xl text-sm font-medium text-danger transition-colors hover:bg-danger/10 focus:outline-none focus:ring-2 focus:ring-danger/40 ${
              isOpen ? "gap-3 px-3" : "justify-center"
            }`}
            aria-label="خروج از حساب"
          >
            <LogOut className="size-5 shrink-0" aria-hidden="true" />
            {isOpen && <span>خروج از حساب</span>}
          </Button>
        </div>
        {!isOpen && tooltip && (
          <span
            role="tooltip"
            className="pointer-events-none fixed right-20 z-[70] -translate-y-1/2 whitespace-nowrap rounded-lg bg-text-primary px-3 py-1.5 text-xs font-medium text-background shadow-lg"
            style={{ top: tooltip.top }}
          >
            {tooltip.label}
          </span>
        )}
        <Modal
          isOpen={isLogoutModalOpen}
          title="خروج از حساب"
          description="آیا مطمئن هستید که می‌خواهید از حساب خود خارج شوید؟"
          onClose={() => setIsLogoutModalOpen(false)}
          closeDisabled={isLoggingOut}
          footer={
            <>
              <Button
                type="button"
                onClick={() => setIsLogoutModalOpen(false)}
                disabled={isLoggingOut}
                className="h-10 rounded-xl border border-border px-4 text-sm font-medium text-text-secondary hover:bg-background disabled:opacity-50"
              >
                انصراف
              </Button>
              <Button
                type="button"
                onClick={() => void confirmLogout()}
                disabled={isLoggingOut}
                className="h-10 rounded-xl bg-danger px-4 text-sm font-semibold text-white hover:bg-danger/90 disabled:opacity-50"
              >
                {isLoggingOut ? "در حال خروج..." : "خروج از حساب"}
              </Button>
            </>
          }
        >
          <p className="text-sm leading-6 text-text-secondary">
            نشست کاربری شما پاک می‌شود و برای ادامه باید دوباره وارد شوید.
          </p>
        </Modal>
      </aside>
    </>
  );
}