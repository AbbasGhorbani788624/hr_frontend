import { useState, type CSSProperties, type ReactNode } from "react";
import { DashboardHeader } from "./DashboardHeader";
import { DashboardSidebar } from "./DashboardSidebar";
import { MainContent } from "./MainContent";

type DashboardLayoutProps = {
  children: ReactNode;
};

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const layoutStyle: CSSProperties & {
    "--dashboard-sidebar-width": string;
  } = {
    "--dashboard-sidebar-width": isSidebarOpen
      ? "min(19rem, calc(100vw - 1rem))"
      : "4rem",
  };

  return (
    <div className="h-dvh overflow-hidden" dir="rtl" style={layoutStyle}>
      <DashboardHeader />
      <DashboardSidebar
        isOpen={isSidebarOpen}
        onToggle={() => setIsSidebarOpen((isOpen) => !isOpen)}
      />
      <MainContent>{children}</MainContent>
    </div>
  );
}
