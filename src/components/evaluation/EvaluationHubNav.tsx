import { NavLink } from "react-router";

const hubTabs = [
  { to: "/evaluation", label: "دوره‌های مدیریت عملکرد", end: true },
  { to: "/evaluation/templates", label: "قالب‌های ارزیابی", end: false },
] as const;

function tabClassName(isActive: boolean) {
  return `inline-flex h-9 items-center rounded-xl border px-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:px-4 ${
    isActive
      ? "border-primary bg-primary text-white"
      : "border-border bg-surface text-text-secondary hover:border-primary/30 hover:text-primary"
  }`;
}

export function EvaluationHubNav() {
  return (
    <nav
      className="flex flex-wrap gap-2"
      role="tablist"
      aria-label="بخش‌های مدیریت عملکرد"
    >
      {hubTabs.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.end}
          role="tab"
          className={({ isActive }) => tabClassName(isActive)}
        >
          {tab.label}
        </NavLink>
      ))}
    </nav>
  );
}