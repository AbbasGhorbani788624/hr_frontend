import type { HubTab } from "./expectationsUrlSync";
import type { OrgScope } from "./types";
import {
  competencyExpectationSources,
  performanceGoalExpectationSources,
} from "./competencyExpectationSources";

export function scopeTitleForHub(scope: OrgScope): string {
  const fromCompetency = competencyExpectationSources.find(
    (row) => row.value === scope,
  );
  if (fromCompetency) return fromCompetency.title;
  if (scope === "EMPLOYEE") return "کارمند";
  const fromGoals = performanceGoalExpectationSources.find(
    (row) => row.value === scope,
  );
  return fromGoals?.title ?? scope;
}

export function expectationsTabBreadcrumbLabel(tab: HubTab | null): string {
  if (tab === "competency") return "شایستگی‌ها";
  return "اهداف عملکردی";
}