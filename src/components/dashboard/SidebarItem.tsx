import { Button } from "../ui/Button";
import { ChevronDown, type LucideIcon } from "lucide-react";
import type { SyntheticEvent } from "react";

export type SidebarItemData = {
  id: string;
  label: string;
  icon: LucideIcon;
  to?: string;
  requiredRoles?: string[];
  children?: { id: string; label: string }[];
};

type SidebarItemProps = {
  item: SidebarItemData;
  isActive: boolean;
  isExpanded: boolean;
  isCollapsed: boolean;
  onClick: () => void;
  onExpand: () => void;
  onTooltipShow: (
    label: string,
    event: SyntheticEvent<HTMLButtonElement>,
  ) => void;
  onTooltipHide: () => void;
};

export function SidebarItem({
  item,
  isActive,
  isExpanded,
  isCollapsed,
  onClick,
  onExpand,
  onTooltipShow,
  onTooltipHide,
}: SidebarItemProps) {
  const Icon = item.icon;
  const hasChildren = Boolean(item.children?.length);

  return (
    <div className="group relative mb-3">
      <div className="flex items-center gap-1">
        <Button
          type="button"
          onClick={onClick}
          className={`flex min-w-0 flex-1 flex-row items-center rounded-xl text-right text-sm font-medium transition-colors cursor-pointer focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar ${
            isActive
              ? "bg-primary text-on-status shadow-sm"
              : "text-text-secondary hover:bg-sidebar-hover hover:text-text-primary"
          } ${
            isCollapsed
              ? "size-10 shrink-0 justify-center"
              : "w-full justify-start gap-3 px-3 py-2.5"
          }`}
          aria-label={item.label}
          onMouseEnter={(event) =>
            isCollapsed && onTooltipShow(item.label, event)
          }
          onMouseLeave={onTooltipHide}
          onFocus={(event) => isCollapsed && onTooltipShow(item.label, event)}
          onBlur={onTooltipHide}
        >
          <Icon className="size-5 shrink-0" aria-hidden="true" />
          {!isCollapsed && <span className="truncate">{item.label}</span>}
        </Button>
        {hasChildren && !isCollapsed && (
          <Button
            type="button"
            onClick={onExpand}
            className={`flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors ${
              isActive
                ? "text-on-status hover:bg-white/15"
                : "text-text-secondary hover:bg-sidebar-hover hover:text-text-primary"
            }`}
            aria-label={`باز و بسته کردن زیرمنوی ${item.label}`}
            aria-expanded={isExpanded}
          >
            <ChevronDown
              className={`size-4 transition-transform ${isExpanded ? "rotate-180" : ""}`}
              aria-hidden="true"
            />
          </Button>
        )}
      </div>
      {hasChildren && isExpanded && !isCollapsed && (
        <div className="mr-6 mt-1 space-y-1 border-r border-border pr-3">
          {item.children?.map((child) => (
            <Button
              key={child.id}
              type="button"
              className="block w-full rounded-lg px-3 py-2 text-right text-sm text-text-secondary transition-colors hover:bg-sidebar-hover hover:text-text-primary"
            >
              {child.label}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}