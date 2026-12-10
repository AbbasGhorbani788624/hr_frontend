import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { GoalDetailDrawer } from "./GoalDetailDrawer";
import { PerformanceGoalFormModal } from "./PerformanceGoalFormModal";
import { ExpectationsOwnerPanel } from "./ExpectationsOwnerPanel";
import { PerformanceGoalsGoalsList } from "./PerformanceGoalsGoalsList";
import type { GoalDefinition, OrgScope } from "./types";
import { useGoalsListProfile } from "./useGoalsListProfile";
import type { EmployeeScopeOption } from "./EmployeeScopeSelector";
import { ExpectationsEmployeeSelectPanel } from "./ExpectationsEmployeeSelectPanel";

type PerformanceGoalsTabProps = {
  companyId: string;
  companyName: string;
  scope: OrgScope;
  entityId: string;
  onScopeChange: (scope: OrgScope) => void;
  onEntityChange: (entityId: string) => void;
  selectedEmployees: EmployeeScopeOption[];
  onEmployeeSelectionChange: (employees: EmployeeScopeOption[]) => void;
  onBatchOwnersCompleted: (employeeIds: string[]) => void;
};

export function PerformanceGoalsTab({
  companyId,
  companyName,
  scope,
  entityId,
  onScopeChange,
  onEntityChange,
  selectedEmployees,
  onEmployeeSelectionChange,
  onBatchOwnersCompleted,
}: PerformanceGoalsTabProps) {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editGoalId, setEditGoalId] = useState<string | null>(null);

  const entityKey = scope === "COMPANY" ? companyId : entityId;
  const ownerReady = scope === "COMPANY" || Boolean(entityId);

  const { listProfile, profilesQuery } = useGoalsListProfile(
    companyId,
    scope,
    entityKey,
  );

  const goalsQuery = useQuery({
    queryKey: ["company", companyId, "goal-definitions", listProfile?.id],
    enabled: Boolean(listProfile?.id) && ownerReady,
    queryFn: async () =>
      (
        await api.get<{ success: true; data: GoalDefinition[] }>(
          `/companies/${encodeURIComponent(companyId)}/entity-profiles/${encodeURIComponent(listProfile!.id)}/goal-definitions`,
        )
      ).data.data,
  });

  const canAddGoal =
    ownerReady && (scope !== "EMPLOYEE" || selectedEmployees.length > 0);
  const canManageGoals = ownerReady;
  const selectedEmployeeIds = selectedEmployees.map((employee) => employee.id);

  const filteredGoals = useMemo(() => {
    let rows = goalsQuery.data ?? [];
    rows = rows.filter((row) => row.status === "ACTIVE" || row.status === "DRAFT");
    if (statusFilter === "ACTIVE" || statusFilter === "DRAFT") {
      rows = rows.filter((row) => row.status === statusFilter);
    }
    const q = search.trim().toLowerCase();
    if (q) {
      rows = rows.filter(
        (row) =>
          row.title.toLowerCase().includes(q) ||
          (row.kpi ?? "").toLowerCase().includes(q),
      );
    }
    return rows;
  }, [goalsQuery.data, statusFilter, search]);

  const invalidateGoals = async () => {
    await profilesQuery.refetch();
    await goalsQuery.refetch();
    await queryClient.invalidateQueries({
      queryKey: ["company", companyId, "performance-goals-coverage"],
    });
    await queryClient.invalidateQueries({
      queryKey: ["company", companyId, "entity-profiles", scope, entityKey],
    });
  };

  const openCreateGoal = () => {
    setEditGoalId(null);
    setFormOpen(true);
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
        <ExpectationsOwnerPanel
          companyId={companyId}
          companyName={companyName}
          panelMode="goals"
          scope={scope}
          entityId={entityId}
          onScopeChange={onScopeChange}
          onEntityChange={onEntityChange}
        />
      </div>

      {scope === "EMPLOYEE" ? (
        <ExpectationsEmployeeSelectPanel
          companyId={companyId}
          selectedEmployees={selectedEmployees}
          activeEmployeeId={entityId}
          onSelectionChange={onEmployeeSelectionChange}
          onActiveEmployeeChange={onEntityChange}
        />
      ) : null}

      {ownerReady ? (
        <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
          <PerformanceGoalsGoalsList
            search={search}
            statusFilter={statusFilter}
            onSearchChange={setSearch}
            onStatusFilterChange={setStatusFilter}
            loading={goalsQuery.isLoading}
            goals={filteredGoals}
            showAddButton={canAddGoal}
            canManageRows={canManageGoals}
            onViewGoal={setSelectedGoalId}
            onEditGoal={(id) => {
              setEditGoalId(id);
              setFormOpen(true);
            }}
            onCreateGoal={openCreateGoal}
          />
        </div>
      ) : null}

      <GoalDetailDrawer
        key={selectedGoalId ?? "closed"}
        companyId={companyId}
        goalId={selectedGoalId}
        canEdit
        onClose={() => setSelectedGoalId(null)}
        onUpdated={() => void invalidateGoals()}
        onEdit={(id) => {
          setSelectedGoalId(null);
          setEditGoalId(id);
          setFormOpen(true);
        }}
      />

      <PerformanceGoalFormModal
        key={`${scope}:${entityKey}:${editGoalId ?? "new"}:${formOpen ? "open" : "closed"}`}
        companyId={companyId}
        companyName={companyName}
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditGoalId(null);
        }}
        onSuccess={() => void invalidateGoals()}
        initialScope={scope}
        initialOwnerId={scope === "COMPANY" ? companyId : entityId}
        initialOwnerIds={
          scope === "EMPLOYEE" && !editGoalId ? selectedEmployeeIds : undefined
        }
        initialOwnerLabels={
          scope === "EMPLOYEE" && !editGoalId
            ? selectedEmployees.map(({ id, name, employeeCode }) => ({
                id,
                name: employeeCode ? `${name} (${employeeCode})` : name,
              }))
            : undefined
        }
        onBatchOwnersCompleted={onBatchOwnersCompleted}
        editGoalId={editGoalId}
      />
    </div>
  );
}