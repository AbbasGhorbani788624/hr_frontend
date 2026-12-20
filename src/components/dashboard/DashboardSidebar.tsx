import { LogOut, Menu } from "lucide-react";
import { useState, type SyntheticEvent } from "react";
import { useLocation, useNavigate } from "react-router";
import { useAuth } from "../../auth/auth-context";
import { isNavPathActive } from "../../navigation/isNavPathActive";
import { useNavigationItems } from "../../navigation/useNavigationItems";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import { SidebarItem } from "./SidebarItem";

type DashboardSidebarProps = {
  isOpen: boolean;
  onToggle: () => void;
};

export function DashboardSidebar({ isOpen, onToggle }: DashboardSidebarProps) {
  const { logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { items: navigationItems, customRolePermissionsPending } =
    useNavigationItems();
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
            className="flex size-9 items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-primary-light hover:text-primary cursor-pointer"
            aria-label="باز و بسته کردن منو"
            aria-expanded={isOpen}
          >
            <Menu className="size-5" aria-hidden="true" />
          </Button>
        </div>
        <nav
          className={`min-h-0 flex-1 overflow-x-hidden overflow-y-auto ${isOpen ? "space-y-1 p-3" : "space-y-1 px-3 py-3"} scrollbar-hide`}
          aria-label="ناوبری اصلی"
        >
          {customRolePermissionsPending ? (
            <p
              className={`rounded-lg border border-warning/30 bg-warning/5 text-xs leading-5 text-text-secondary ${
                isOpen ? "px-3 py-2" : "sr-only"
              }`}
              role="status"
            >
              منوی مدیریت بر اساس مجوزهای نقش سفارشی شما به‌زودی فعال می‌شود؛
              فعلاً فقط بخش‌های شخصی در دسترس است.
            </p>
          ) : null}
          {navigationItems.map((item) => (
            <SidebarItem
              key={item.id}
              item={item}
              isActive={
                item.to ? isNavPathActive(location.pathname, item.to) : false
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
            className={`flex h-10 w-full items-center rounded-xl text-sm font-medium text-danger transition-colors hover:bg-danger/10 ${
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
                variant="secondary"
                onClick={() => setIsLogoutModalOpen(false)}
                disabled={isLoggingOut}
              >
                انصراف
              </Button>
              <Button
                type="button"
                variant="danger"
                onClick={() => void confirmLogout()}
                disabled={isLoggingOut}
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