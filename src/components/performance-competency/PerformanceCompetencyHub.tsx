import { Target, TrendingUp } from "lucide-react";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import type { OrgScope } from "./types";
import { PerformanceGoalsTab } from "./PerformanceGoalsTab";
import { CompetencyExpectationsTab } from "./CompetencyExpectationsTab";
import type { EmployeeScopeOption } from "./EmployeeScopeSelector";
type HubTab = "goals" | "competency";

const hubScopes: OrgScope[] = [
  "COMPANY",
  "DEPARTMENT",
  "POSITION",
  "JOB",
  "EMPLOYEE",
];

function scopeFromQuery(value: string | null): OrgScope | null {
  if (!value) return null;
  return hubScopes.includes(value as OrgScope) ? (value as OrgScope) : null;
}

type PerformanceCompetencyHubProps = {
  companyId: string;
  companyName: string;
};

export function PerformanceCompetencyHub({
  companyId,
  companyName,
}: PerformanceCompetencyHubProps) {
  const [searchParams] = useSearchParams();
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

    const scopeParam = scopeFromQuery(searchParams.get("scope"));
    if (!scopeParam) return;

    setScope(scopeParam);
  }, [searchParams, companyId]);

  useEffect(() => {
    const scopeParam = scopeFromQuery(searchParams.get("scope"));
    if (!scopeParam) return;

    if (scopeParam === "COMPANY") {
      setEntityId(companyId);
      return;
    }

    const ownerParam = searchParams.get("ownerId");
    if (ownerParam) {
      setEntityId(ownerParam);
    }
  }, [searchParams, companyId]);

  const handleScopeChange = (next: OrgScope) => {
    setScope(next);
    setEntityId(
      next === "COMPANY"
        ? companyId
        : next === "EMPLOYEE"
          ? (selectedEmployees[0]?.id ?? "")
          : "",
    );
  };

  const handleCompletedEmployeeOwners = (completedIds: string[]) => {
    const remaining = selectedEmployees.filter(
      (employee) => !completedIds.includes(employee.id),
    );
    setSelectedEmployees(remaining);
  };

  const ownerProps = {
    companyId,
    companyName,
    scope,
    entityId,
    onScopeChange: handleScopeChange,
    onEntityChange: setEntityId,
  };

  return (
    <div className="space-y-6">
      <div
        className="grid gap-2 rounded-2xl border border-border bg-surface p-2 sm:grid-cols-2"
        role="tablist"
        aria-label="بخش‌های عملکرد و شایستگی"
      >
        <TabButton
          active={tab === "goals"}
          onClick={() => setTab("goals")}
          icon={TrendingUp}
          label="اهداف عملکردی"
          description="تعریف و مدیریت اهداف برای مالک انتخاب‌شده"
        />
        <TabButton
          active={tab === "competency"}
          onClick={() => setTab("competency")}
          icon={Target}
          label="شایستگی‌ها"
          description="مدیر شرکت و AI — بدون ادغام منابع"
        />
      </div>

      <div role="tabpanel">
        {tab === "goals" ? (
          <PerformanceGoalsTab
            {...ownerProps}
            selectedEmployees={scope === "EMPLOYEE" ? selectedEmployees : []}
            onEmployeeSelectionChange={setSelectedEmployees}
            onBatchOwnersCompleted={handleCompletedEmployeeOwners}
          />
        ) : (
          <CompetencyExpectationsTab
            {...ownerProps}
            selectedEmployees={scope === "EMPLOYEE" ? selectedEmployees : []}
            onEmployeeSelectionChange={setSelectedEmployees}
            onBatchOwnersCompleted={handleCompletedEmployeeOwners}
          />
        )}
      </div>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon: Icon,
  label,
  description,
}: {
  active: boolean;
  onClick: () => void;
  icon: typeof Target;
  label: string;
  description: string;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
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
    </button>
  );
}
