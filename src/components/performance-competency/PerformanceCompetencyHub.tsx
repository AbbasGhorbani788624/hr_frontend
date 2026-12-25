import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import type { OrgScope } from "./types";
import { PerformanceGoalsTab } from "./PerformanceGoalsTab";
import { CompetencyExpectationsTab } from "./CompetencyExpectationsTab";
import type { EmployeeScopeOption } from "./EmployeeScopeSelector";
import {
  buildExpectationsSearchParams,
  fetchEmployeeScopeOptions,
  parseEmployeeIdsParam,
} from "./expectationsUrlSync";
import { ExpectationsScopeCards } from "./ExpectationsScopeCards";
import {
  ExpectationsTypeTabs,
  type ExpectationsHubTab,
} from "./ExpectationsTypeTabs";

const competencyHubScopes: OrgScope[] = [
  "COMPANY",
  "DEPARTMENT",
  "POSITION",
  "JOB",
  "EMPLOYEE",
];

const performanceGoalHubScopes: OrgScope[] = [
  "COMPANY",
  "DEPARTMENT",
  "POSITION",
  "JOB",
];

function scopeFromQuery(
  value: string | null,
  allowed: OrgScope[],
): OrgScope | null {
  if (!value) return null;
  return allowed.includes(value as OrgScope) ? (value as OrgScope) : null;
}

type PerformanceCompetencyHubProps = {
  companyId: string;
  companyName: string;
};

export function PerformanceCompetencyHub({
  companyId,
  companyName,
}: PerformanceCompetencyHubProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const goalsPanelId = useId();
  const competencyPanelId = useId();
  const [tab, setTab] = useState<ExpectationsHubTab>("goals");
  const [scope, setScope] = useState<OrgScope>("COMPANY");
  const [entityId, setEntityId] = useState(companyId);
  const [selectedEmployees, setSelectedEmployees] = useState<
    EmployeeScopeOption[]
  >([]);

  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam === "competency") {
      setTab("competency");
    } else if (tabParam === "goals") {
      setTab("goals");
    } else {
      setTab("goals");
    }

    const goalsTab = tabParam !== "competency";
    const allowed = goalsTab ? performanceGoalHubScopes : competencyHubScopes;
    const scopeParam = scopeFromQuery(searchParams.get("scope"), allowed);
    if (!scopeParam) return;

    setScope(scopeParam);
  }, [searchParams, companyId]);

  useEffect(() => {
    if (tab === "goals" && !performanceGoalHubScopes.includes(scope)) {
      setScope("COMPANY");
      setEntityId(companyId);
      setSelectedEmployees([]);
    }
  }, [tab, scope, companyId]);

  useEffect(() => {
    const allowed =
      tab === "goals" ? performanceGoalHubScopes : competencyHubScopes;
    const scopeParam = scopeFromQuery(searchParams.get("scope"), allowed);
    if (!scopeParam) return;

    if (scopeParam === "COMPANY") {
      setEntityId(companyId);
      return;
    }

    const ownerParam = searchParams.get("ownerId");
    setEntityId(ownerParam ?? "");
  }, [searchParams, companyId, tab]);

  const selectedEmployeesRef = useRef(selectedEmployees);
  selectedEmployeesRef.current = selectedEmployees;

  const syncUrl = useCallback(
    (
      nextTab: ExpectationsHubTab,
      nextScope: OrgScope,
      nextEntityId: string,
      employees = selectedEmployeesRef.current,
    ) => {
      setSearchParams(
        buildExpectationsSearchParams({
          tab: nextTab,
          scope: nextScope,
          entityId: nextEntityId,
          companyId,
          selectedEmployees:
            nextTab === "competency" && nextScope === "EMPLOYEE"
              ? employees
              : [],
        }),
        { replace: false },
      );
    },
    [setSearchParams, companyId],
  );

  const handleScopeChange = (next: OrgScope) => {
    const nextEntityId =
      next === "COMPANY"
        ? companyId
        : next === "EMPLOYEE"
          ? (selectedEmployees[0]?.id ?? "")
          : "";
    setScope(next);
    setEntityId(nextEntityId);
    syncUrl(tab, next, nextEntityId);
  };

  const handleEntityChange = (nextId: string) => {
    setEntityId(nextId);
    syncUrl(tab, scope, nextId);
  };

  const handleEmployeeSelectionChange = (employees: EmployeeScopeOption[]) => {
    setSelectedEmployees(employees);
    const nextEntityId =
      employees.some((e) => e.id === entityId)
        ? entityId
        : (employees[0]?.id ?? "");
    if (nextEntityId !== entityId) {
      setEntityId(nextEntityId);
    }
    syncUrl(tab, scope, nextEntityId || entityId, employees);
  };

  const employeeIdsParam = searchParams.get("employeeIds") ?? "";

  useEffect(() => {
    if (tab !== "competency" || scope !== "EMPLOYEE") return;

    const ids = parseEmployeeIdsParam(employeeIdsParam);
    if (ids.length === 0) return;

    const current = selectedEmployeesRef.current
      .map((e) => e.id)
      .sort()
      .join(",");
    const requested = [...ids].sort().join(",");
    if (current === requested) return;

    let cancelled = false;
    void fetchEmployeeScopeOptions(companyId, ids).then((employees) => {
      if (cancelled || employees.length === 0) return;
      setSelectedEmployees(employees);
      const ownerParam = searchParams.get("ownerId");
      const nextOwner =
        ownerParam && employees.some((e) => e.id === ownerParam)
          ? ownerParam
          : employees[0]!.id;
      setEntityId(nextOwner);
    });

    return () => {
      cancelled = true;
    };
  }, [tab, scope, employeeIdsParam, companyId, searchParams]);

  const selectTab = (next: ExpectationsHubTab) => {
    setTab(next);
    if (next === "goals" && !performanceGoalHubScopes.includes(scope)) {
      setScope("COMPANY");
      setEntityId(companyId);
      setSelectedEmployees([]);
      syncUrl(next, "COMPANY", companyId);
      return;
    }
    syncUrl(next, scope, entityId);
  };

  const handleCompletedEmployeeOwners = (completedIds: string[]) => {
    const remaining = selectedEmployees.filter(
      (employee) => !completedIds.includes(employee.id),
    );
    setSelectedEmployees(remaining);
  };

  const tabContentProps = {
    companyId,
    companyName,
    scope,
    entityId,
    onEntityChange: handleEntityChange,
  };

  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
      <section className="border-b border-border px-3 py-3 sm:px-4">
        <ExpectationsScopeCards
          panelMode={tab}
          companyId={companyId}
          companyName={companyName}
          scope={scope}
          entityId={entityId}
          onScopeChange={handleScopeChange}
          onEntityChange={handleEntityChange}
        />
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2.5 sm:px-4">
        <ExpectationsTypeTabs
          tab={tab}
          goalsPanelId={goalsPanelId}
          competencyPanelId={competencyPanelId}
          onSelect={selectTab}
        />
      </div>

      <div
        role="tabpanel"
        id={tab === "goals" ? goalsPanelId : competencyPanelId}
        aria-labelledby={
          tab === "goals"
            ? "expectations-tab-goals"
            : "expectations-tab-competency"
        }
        tabIndex={0}
        className="px-3 py-4 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/30 sm:px-4"
      >
        {tab === "goals" ? (
          <PerformanceGoalsTab
            companyId={companyId}
            companyName={companyName}
            scope={scope}
            entityId={entityId}
            embedded
          />
        ) : (
          <CompetencyExpectationsTab
            {...tabContentProps}
            embedded
            selectedEmployees={scope === "EMPLOYEE" ? selectedEmployees : []}
            onEmployeeSelectionChange={handleEmployeeSelectionChange}
            onBatchOwnersCompleted={handleCompletedEmployeeOwners}
          />
        )}
      </div>
    </article>
  );
}