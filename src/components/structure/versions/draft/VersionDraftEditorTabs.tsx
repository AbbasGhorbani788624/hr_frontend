import type { ReactNode } from "react";

export type DraftEditorTabId =
  | "departments"
  | "positions"
  | "relations"
  | "jobCatalog"
  | "jobs"
  | "assignments"
  | "mapPreview";

const tabs: { id: DraftEditorTabId; label: string }[] = [
  { id: "departments", label: "واحدها" },
  { id: "positions", label: "پست‌ها" },
  { id: "relations", label: "روابط مدیریتی" },
  { id: "jobCatalog", label: "خانواده و رده شغل" },
  { id: "jobs", label: "مشاغل" },
  { id: "assignments", label: "انتساب‌ها و Import" },
  { id: "mapPreview", label: "پیش‌نمایش نقشه" },
];

export function VersionDraftEditorTabs({
  active,
  onChange,
}: {
  active: DraftEditorTabId;
  onChange: (id: DraftEditorTabId) => void;
}) {
  return (
    <div
      className="flex flex-wrap gap-2 rounded-xl border border-border bg-background/50 p-2"
      role="tablist"
      aria-label="بخش‌های طراحی نسخه"
    >
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={active === tab.id}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
            active === tab.id ? "bg-primary text-white" : "text-text-secondary hover:bg-surface"
          }`}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

export function DraftEditorTabPanel({
  active,
  id,
  children,
}: {
  active: DraftEditorTabId;
  id: DraftEditorTabId;
  children: ReactNode;
}) {
  if (active !== id) {
    return null;
  }
  return (
    <div role="tabpanel" className="mt-2">
      {children}
    </div>
  );
}