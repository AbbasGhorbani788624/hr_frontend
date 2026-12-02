import {
  LayoutDashboard,
  LogOut,
  Menu,
  UserRound,
  UserPlus,
  Tags,
  BriefcaseBusiness,
  Network,
  Building2,
} from "lucide-react";
import { useState, type SyntheticEvent } from "react";
import { useLocation, useNavigate } from "react-router";
import { useAuth } from "../../auth/auth-context";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import { SidebarItem, type SidebarItemData } from "./SidebarItem";

const navigationItems: SidebarItemData[] = [
  {
    id: "dashboard",
    label: "داشبورد",
    icon: LayoutDashboard,
    to: "/",
    requiredRoles: ["COMPANY_ADMIN", "EMPLOYEE"],
  },
  {
    id: "profile",
    label: "پروفایل",
    icon: UserRound,
    to: "/profile",
    requiredRoles: ["COMPANY_ADMIN", "EMPLOYEE"],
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
    id: "employees",
    label: "کاربران",
    icon: UserPlus,
    to: "/users",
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
    id: "jobs",
    label: "مشاغل",
    icon: BriefcaseBusiness,
    to: "/jobs",
    requiredRoles: ["COMPANY_ADMIN"],
  },
  {
    id: "positions",
    label: "پست‌های سازمانی",
    icon: Network,
    to: "/positions",
    requiredRoles: ["COMPANY_ADMIN"],
  },
];

type DashboardSidebarProps = {
  isOpen: boolean;
  onToggle: () => void;
};

export function DashboardSidebar({ isOpen, onToggle }: DashboardSidebarProps) {
  const { hasAnyRole, logout } = useAuth();
  const isSuperAdmin = hasAnyRole(["SUPER_ADMIN"]);
  const location = useLocation();
  const navigate = useNavigate();
  const [activeItem, setActiveItem] = useState("dashboard");
  const [expandedItem, setExpandedItem] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<{ label: string; top: number } | null>(
    null,
  );
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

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
      <button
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
          <button
            type="button"
            onClick={onToggle}
            className="flex size-9 items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-primary-light hover:text-primary focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer"
            aria-label="باز و بسته کردن منو"
            aria-expanded={isOpen}
          >
            <Menu className="size-5" aria-hidden="true" />
          </button>
        </div>
        <nav
          className={`min-h-0 flex-1 space-y-4 overflow-x-hidden overflow-y-auto ${isOpen ? "p-3" : "px-3 py-3"} scrollbar-hide`}
          aria-label="ناوبری اصلی"
        >
          {navigationItems
            .filter(
              (item) =>
                isSuperAdmin
                  ? item.requiredRoles?.includes("SUPER_ADMIN")
                  : !item.requiredRoles?.length ||
                    hasAnyRole(item.requiredRoles),
            )
            .map((item) => (
              <SidebarItem
                key={item.id}
                item={item}
                isActive={
                  item.to
                    ? location.pathname === item.to ||
                      location.pathname.startsWith(`${item.to}/`)
                    : activeItem === item.id
                }
                isExpanded={expandedItem === item.id}
                isCollapsed={!isOpen}
                onClick={() => {
                  setActiveItem(item.id);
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
          <button
            type="button"
            onClick={() => setIsLogoutModalOpen(true)}
            className={`flex h-10 w-full items-center rounded-xl text-sm font-medium text-danger transition-colors hover:bg-danger/10 focus:outline-none focus:ring-2 focus:ring-danger/40 ${
              isOpen ? "gap-3 px-3" : "justify-center"
            }`}
            aria-label="خروج از حساب"
          >
            <LogOut className="size-5 shrink-0" aria-hidden="true" />
            {isOpen && <span>خروج از حساب</span>}
          </button>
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
