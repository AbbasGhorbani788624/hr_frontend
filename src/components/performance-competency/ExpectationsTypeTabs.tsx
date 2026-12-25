import { Target, TrendingUp } from "lucide-react";
import { Button } from "../ui/Button";

export type ExpectationsHubTab = "goals" | "competency";

type ExpectationsTypeTabsProps = {
  tab: ExpectationsHubTab;
  goalsPanelId: string;
  competencyPanelId: string;
  onSelect: (tab: ExpectationsHubTab) => void;
};

export function ExpectationsTypeTabs({
  tab,
  goalsPanelId,
  competencyPanelId,
  onSelect,
}: ExpectationsTypeTabsProps) {
  return (
    <div
      className="inline-flex w-full max-w-md rounded-xl border border-border bg-background/50 p-1 sm:w-auto"
      role="tablist"
      aria-label="نوع انتظار"
      onKeyDown={(event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        onSelect(tab === "goals" ? "competency" : "goals");
      }}
    >
      <TabChip
        id="expectations-tab-goals"
        panelId={goalsPanelId}
        active={tab === "goals"}
        onClick={() => onSelect("goals")}
        icon={TrendingUp}
        label="اهداف عملکردی"
      />
      <TabChip
        id="expectations-tab-competency"
        panelId={competencyPanelId}
        active={tab === "competency"}
        onClick={() => onSelect("competency")}
        icon={Target}
        label="شایستگی‌ها"
      />
    </div>
  );
}

function TabChip({
  id,
  panelId,
  active,
  onClick,
  icon: Icon,
  label,
}: {
  id: string;
  panelId: string;
  active: boolean;
  onClick: () => void;
  icon: typeof Target;
  label: string;
}) {
  return (
    <Button
      id={id}
      type="button"
      role="tab"
      aria-selected={active}
      aria-controls={panelId}
      tabIndex={active ? 0 : -1}
      onClick={onClick}
      className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors sm:flex-none sm:min-w-[9.5rem] ${
        active
          ? "bg-primary text-white shadow-sm"
          : "text-text-secondary hover:text-text-primary"
      }`}
    >
      <Icon className="size-4 shrink-0" aria-hidden />
      {label}
    </Button>
  );
}