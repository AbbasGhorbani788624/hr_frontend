"use client";

import type { ReactNode } from "react";
import {
  LibraryBig,
  MessageSquareText,
  PanelRightClose,
  PanelRightOpen,
  Pin,
  Search,
  SquarePen,
} from "lucide-react";
import { Button } from "@/ui/button";
import { cn } from "@/lib/utils/cn";

const RAIL_WIDTH = "3.25rem";
const EXPANDED_WIDTH = "16.5rem";

type Props = {
  expanded: boolean;
  onToggleExpanded: () => void;
  onClose: () => void;
  onNewChat: () => void;
};

type RailButtonProps = {
  label: string;
  onClick?: () => void;
  active?: boolean;
  children: ReactNode;
};

function RailButton({ label, onClick, active, children }: RailButtonProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={onClick}
      aria-label={label}
      className={cn(
        "size-10 shrink-0 rounded-xl text-muted-foreground transition-colors",
        "hover:bg-sidebar-accent hover:text-sidebar-foreground",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
        active && "bg-sidebar-accent text-sidebar-foreground",
      )}
    >
      {children}
    </Button>
  );
}

type NavRowProps = {
  label: string;
  onClick?: () => void;
  highlight?: boolean;
  children: ReactNode;
};

function NavRow({ label, onClick, highlight, children }: NavRowProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      onClick={onClick}
      className={cn(
        "h-10 w-full justify-start gap-2.5 rounded-xl px-3 text-start transition-colors",
        "text-sm font-normal text-sidebar-foreground",
        "hover:bg-sidebar-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
        highlight && "bg-sidebar-accent font-medium",
      )}
    >
      <span className="flex size-5 shrink-0 items-center justify-center text-muted-foreground">
        {children}
      </span>
      <span className="truncate leading-none">{label}</span>
    </Button>
  );
}

const iconProps = { className: "size-[1.125rem]", strokeWidth: 1.75 as const };

export function ChatSidebar({
  expanded,
  onToggleExpanded,
  onClose,
  onNewChat,
}: Props) {
  return (
    <>
      {expanded ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="absolute inset-0 z-20 h-full w-full rounded-none bg-black/30 backdrop-blur-[2px] hover:bg-black/30 lg:hidden"
          onClick={onClose}
          aria-label="بستن نوار کناری با کلیک روی پس‌زمینه"
        />
      ) : null}
      <aside
        id="ai-chat-sidebar"
        aria-label="نوار کناری گفت‌وگو"
        className={cn(
          "ai-chat-sidebar z-30 flex shrink-0 flex-col overflow-hidden border-l border-border/60 bg-sidebar text-sidebar-foreground transition-[width] duration-200 ease-out",
          "absolute inset-y-0 right-0 lg:relative lg:inset-auto",
          expanded
            ? "w-[var(--ai-chat-sidebar-width)] shadow-xl shadow-black/5 lg:shadow-none"
            : "w-[var(--ai-chat-sidebar-rail-width)]",
        )}
        style={
          {
            "--ai-chat-sidebar-rail-width": RAIL_WIDTH,
            "--ai-chat-sidebar-width": EXPANDED_WIDTH,
          } as React.CSSProperties
        }
      >
        {expanded ? (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex items-start justify-between gap-2 px-3 py-3">
              
              <RailButton
                label="بستن نوار کناری"
                onClick={onToggleExpanded}
              >
                <PanelRightClose {...iconProps} />
              </RailButton>
            </div>

            <nav className="flex flex-1 flex-col gap-0.5 p-2" aria-label="میان‌برهای گفت‌وگو">
              <NavRow label="گفت‌وگوی جدید" onClick={onNewChat} highlight>
                <SquarePen {...iconProps} />
              </NavRow>
              
            </nav>

            <p className="border-t border-border/40 px-4 py-3 text-xs leading-5 text-muted-foreground">
              تاریخچه و جستجو به‌زودی در این بخش نمایش داده می‌شود.
            </p>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col items-center gap-1 px-2 py-3">
            <RailButton
              label="باز کردن نوار کناری"
              onClick={onToggleExpanded}
            >
              <PanelRightOpen {...iconProps} />
            </RailButton>
            <RailButton label="گفت‌وگوی جدید" onClick={onNewChat} active>
              <SquarePen {...iconProps} />
            </RailButton>

        </div>
      )}
      </aside>
    </>
  );
}