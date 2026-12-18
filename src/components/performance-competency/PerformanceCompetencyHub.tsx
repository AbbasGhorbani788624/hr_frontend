import { Button } from "../ui/Button";
import { Target, TrendingUp } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import type { OrgScope } from "./types";
import { PerformanceGoalsTab } from "./PerformanceGoalsTab";
import { CompetencyExpectationsTab } from "./CompetencyExpectationsTab";
import type { EmployeeScopeOption } from "./EmployeeScopeSelector";
import { ExpectationsHubGuide } from "./ExpectationsHubGuide";
import { ExpectationsOwnerPanel } from "./ExpectationsOwnerPanel";
import { ExpectationsScopeSummary } from "./ExpectationsScopeSummary";
import { ExpectationsTerminologyBanner } from "./ExpectationsTerminologyBanner";
import {
  competencyTabGuide,
  goalsTabGuide,
} from "./expectationsPageCopy";
import {
  buildExpectationsSearchParams,
  fetchEmployeeScopeOptions,
  parseEmployeeIdsParam,
} from "./expectationsUrlSync";
import { useGoalsListProfile } from "./useGoalsListProfile";
import { useOrgEntityOptions } from "./useOrgEntityOptions";
type HubTab = "goals" | "competency";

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
  const [tab, setTab] = useState<HubTab>("goals");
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
      nextTab: HubTab,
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

  const selectTab = (next: HubTab) => {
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

  const tabGuide =
    tab === "goals"
      ? { title: "اهداف عملکردی", body: goalsTabGuide }
      : { title: "شایستگی‌ها", body: competencyTabGuide };

  const entityKey = scope === "COMPANY" ? companyId : entityId;
  const ownerReady = scope === "COMPANY" || Boolean(entityId);
  const { listProfile, profilesQuery } = useGoalsListProfile(
    companyId,
    scope,
    entityKey,
  );
  const { options: ownerOptions } = useOrgEntityOptions(
    companyId,
    scope,
    companyName,
    tab === "competency",
  );
  const ownerLabel =
    scope === "COMPANY"
      ? companyName
      : scope === "EMPLOYEE"
        ? (selectedEmployees.find((e) => e.id === entityId)?.name ??
          ownerOptions.find((o) => o.id === entityId)?.label ??
          "—")
        : (ownerOptions.find((o) => o.id === entityId)?.label ?? "—");

  return (
    <div className="space-y-5">
      <ExpectationsTerminologyBanner />

      <section
        className="rounded-2xl border border-border bg-surface p-4 sm:p-5"
        aria-labelledby="expectations-owner-panel-title"
      >
        <p
          id="expectations-owner-panel-title"
          className="mb-3 text-xs font-semibold uppercase tracking-wide text-primary"
        >
          گام ۱ · انتخاب مالک انتظارات
        </p>
        <ExpectationsOwnerPanel
          companyId={companyId}
          companyName={companyName}
          panelMode={tab}
          scope={scope}
          entityId={entityId}
          onScopeChange={handleScopeChange}
          onEntityChange={handleEntityChange}
        />
        {ownerReady ? (
          <ExpectationsScopeSummary
            scope={scope}
            ownerLabel={ownerLabel}
            profileStatus={listProfile?.status ?? null}
            profileLoading={profilesQuery.isLoading}
          />
        ) : null}
      </section>

      <ExpectationsHubGuide title={tabGuide.title} body={tabGuide.body} />

      <div
        className="grid gap-2 rounded-2xl border border-border bg-surface p-2 sm:grid-cols-2"
        role="tablist"
        aria-label="بخش‌های عملکرد و شایستگی"
        onKeyDown={(event) => {
          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
          event.preventDefault();
          selectTab(tab === "goals" ? "competency" : "goals");
        }}
      >
        <TabButton
          id="expectations-tab-goals"
          panelId={goalsPanelId}
          active={tab === "goals"}
          onClick={() => selectTab("goals")}
          icon={TrendingUp}
          label="اهداف عملکردی"
          description="شرکت و واحد: دستی · پست و شغل: با AI"
        />
        <TabButton
          id="expectations-tab-competency"
          panelId={competencyPanelId}
          active={tab === "competency"}
          onClick={() => selectTab("competency")}
          icon={Target}
          label="شایستگی‌ها"
          description="شرکت، واحد، پست، شغل و کارمند"
        />
      </div>

      <div
        role="tabpanel"
        id={tab === "goals" ? goalsPanelId : competencyPanelId}
        aria-labelledby={
          tab === "goals" ? "expectations-tab-goals" : "expectations-tab-competency"
        }
        tabIndex={0}
        className="outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 rounded-xl"
      >
        {tab === "goals" ? (
          <PerformanceGoalsTab
            companyId={companyId}
            companyName={companyName}
            scope={scope}
            entityId={entityId}
          />
        ) : (
          <CompetencyExpectationsTab
            {...tabContentProps}
            selectedEmployees={scope === "EMPLOYEE" ? selectedEmployees : []}
            onEmployeeSelectionChange={handleEmployeeSelectionChange}
            onBatchOwnersCompleted={handleCompletedEmployeeOwners}
          />
        )}
      </div>
    </div>
  );
}

function TabButton({
  id,
  panelId,
  active,
  onClick,
  icon: Icon,
  label,
  description,
}: {
  id: string;
  panelId: string;
  active: boolean;
  onClick: () => void;
  icon: typeof Target;
  label: string;
  description: string;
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
      className={`flex min-h-20 flex-col items-start gap-1 rounded-xl border px-4 py-3 text-right transition-colors ${
        active
          ? "border-primary bg-primary-light/40 shadow-sm"
          : "border-transparent hover:border-primary/30 hover:bg-background"
      }`}
    >
      <span className="flex items-center gap-2 text-sm font-bold text-text-primary">
        <Icon className="size-4 text-primary" aria-hidden="true" />
        {label}
      </span>
      <span className="text-[11px] leading-4 text-text-secondary">
        {description}
      </span>
    </Button>
  );
}
