import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, getApiErrorMessage } from "../../lib/api";
import { ExpectationsOwnerReadyGate } from "./ExpectationsOwnerReadyGate";
import { GoalDetailDrawer } from "./GoalDetailDrawer";
import { PerformanceGoalFormModal } from "./PerformanceGoalFormModal";
import { PerformanceGoalsGoalsList } from "./PerformanceGoalsGoalsList";
import type { GoalDefinition, OrgScope } from "./types";
import { useGoalsListProfile } from "./useGoalsListProfile";

type PerformanceGoalsTabProps = {
  companyId: string;
  companyName: string;
  scope: OrgScope;
  entityId: string;
  embedded?: boolean;
};

export function PerformanceGoalsTab({
  companyId,
  companyName,
  scope,
  entityId,
  embedded = false,
}: PerformanceGoalsTabProps) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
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

  const canAddGoal = ownerReady;
  const canManageGoals = ownerReady;

  const filteredGoals = useMemo(() => {
    let rows = (goalsQuery.data ?? []).filter((row) => row.status === "ACTIVE");
    const q = search.trim().toLowerCase();
    if (q) {
      rows = rows.filter((row) => {
        const code =
          row.measurementMethod?.trim() || row.kpi?.trim() || "";
        return (
          row.title.toLowerCase().includes(q) ||
          (row.description ?? "").toLowerCase().includes(q) ||
          code.toLowerCase().includes(q)
        );
      });
    }
    return rows;
  }, [goalsQuery.data, search]);

  useEffect(() => {
    setPage(1);
  }, [search, scope, entityKey]);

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
    setSelectedGoalId(null);
    setEditGoalId(null);
    setFormOpen(true);
  };

  const openEditGoal = (id: string) => {
    setSelectedGoalId(null);
    setEditGoalId(id);
    setFormOpen(true);
  };

  const openViewGoal = (id: string) => {
    setFormOpen(false);
    setEditGoalId(null);
    setSelectedGoalId(id);
  };

  const goalsError =
    goalsQuery.isError
      ? getApiErrorMessage(goalsQuery.error, "بارگذاری فهرست اهداف ناموفق بود.")
      : null;

  const list = (
    <PerformanceGoalsGoalsList
      search={search}
      onSearchChange={setSearch}
      page={page}
      onPageChange={setPage}
      loading={goalsQuery.isLoading}
      errorMessage={goalsError}
      goals={filteredGoals}
      showAddButton={canAddGoal}
      canManageRows={canManageGoals}
      onViewGoal={openViewGoal}
      onEditGoal={openEditGoal}
      onCreateGoal={openCreateGoal}
      listTitle="اهداف تعریف‌شده"
    />
  );

  return (
    <div className={embedded ? "space-y-3" : "space-y-5"}>
      {!ownerReady ? (
        <ExpectationsOwnerReadyGate scope={scope} panelMode="goals" />
      ) : (
        list
      )}

      <GoalDetailDrawer
        key={selectedGoalId ?? "closed"}
        companyId={companyId}
        goalId={selectedGoalId}
        canEdit
        expectationsSimple
        onClose={() => setSelectedGoalId(null)}
        onUpdated={() => void invalidateGoals()}
        onEdit={openEditGoal}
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
        editGoalId={editGoalId}
        simpleOrganizationalMode
      />
    </div>
  );
}