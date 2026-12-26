import { Button } from "../ui/Button";
import {
  type AssignmentWorkspaceTab,
  WORKSPACE_TAB_LABELS,
} from "./evaluationAssignmentWorkspace";

type EvaluationAssignmentPhaseTabsProps = {
  active: AssignmentWorkspaceTab;
  currentPhase: "INITIAL" | "DURING" | "FINAL" | null;
  onSelect: (tab: AssignmentWorkspaceTab) => void;
  /** When assignment is closed, all phase tabs are available for read-only history. */
  enableAllPhases?: boolean;
};

function tabEnabled(
  tab: AssignmentWorkspaceTab,
  currentPhase: "INITIAL" | "DURING" | "FINAL" | null,
  enableAllPhases: boolean,
): boolean {
  if (enableAllPhases) {
    return true;
  }
  if (!currentPhase) {
    return tab === "INITIAL";
  }
  const rank = { INITIAL: 0, DURING: 1, END: 2 } as const;
  const phaseRank = { INITIAL: 0, DURING: 1, FINAL: 2 } as const;
  return rank[tab] <= phaseRank[currentPhase];
}

export function EvaluationAssignmentPhaseTabs({
  active,
  currentPhase,
  onSelect,
  enableAllPhases = false,
}: EvaluationAssignmentPhaseTabsProps) {
  const tabs: AssignmentWorkspaceTab[] = ["INITIAL", "DURING", "END"];

  return (
    <div
      className="flex flex-wrap gap-2 border-b border-border pb-3"
      role="tablist"
      aria-label="فازهای تخصیص ارزیابی"
    >
      {tabs.map((tab) => {
        const enabled = tabEnabled(tab, currentPhase, enableAllPhases);
        const isActive = active === tab;
        const tabId = `workspace-tab-${tab}`;
        const panelId = `assignment-tabpanel-${tab}`;
        return (
          <Button
            key={tab}
            id={tabId}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-controls={panelId}
            tabIndex={isActive ? 0 : -1}
            disabled={!enabled}
            onClick={() => onSelect(tab)}
            className={`h-10 rounded-xl border px-3 text-xs font-semibold transition-colors sm:text-sm ${
              isActive
                ? "border-primary bg-primary text-white"
                : enabled
                  ? "border-border bg-surface text-text-secondary hover:border-primary/30"
                  : "cursor-not-allowed border-border bg-background text-text-secondary opacity-50"
            }`}
          >
            {WORKSPACE_TAB_LABELS[tab]}
          </Button>
        );
      })}
    </div>
  );
}