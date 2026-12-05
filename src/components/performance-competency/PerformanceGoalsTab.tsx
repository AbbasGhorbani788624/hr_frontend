import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { api } from "../../lib/api";
import { Button } from "../ui/Button";
import { GoalDetailDrawer } from "./GoalDetailDrawer";
import { PerformanceGoalFormModal } from "./PerformanceGoalFormModal";
import { ExpectationsOwnerPanel } from "./ExpectationsOwnerPanel";
import { PerformanceGoalsGoalsList } from "./PerformanceGoalsGoalsList";
import type { GoalDefinition, OrgScope } from "./types";
import { useGoalsListProfile } from "./useGoalsListProfile";

type PerformanceGoalsTabProps = {
  companyId: string;
  companyName: string;
  scope: OrgScope;
  entityId: string;
  profileId: string;
  onScopeChange: (scope: OrgScope) => void;
  onEntityChange: (entityId: string) => void;
  onProfileIdChange: (id: string) => void;
};

export function PerformanceGoalsTab({
  companyId,
  companyName,
  scope,
  entityId,
  profileId,
  onScopeChange,
  onEntityChange,
  onProfileIdChange,
}: PerformanceGoalsTabProps) {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editGoalId, setEditGoalId] = useState<string | null>(null);
  const [profileError, setProfileError] = useState("");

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

  const canManageGoals = ownerReady;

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
    <div className="space-y-4">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
       
        <Button
          type="button"
          onClick={openCreateGoal}
          disabled={!canManageGoals}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-5 text-sm text-white"
        >
          <Plus className="size-4" />
          افزودن هدف
        </Button>
      </header>

      <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5 space-y-5">
        <ExpectationsOwnerPanel
          companyId={companyId}
          companyName={companyName}
          panelMode="goals"
          scope={scope}
          entityId={entityId}
          profileId={profileId}
          onScopeChange={onScopeChange}
          onEntityChange={onEntityChange}
          onProfileIdChange={onProfileIdChange}
          onProfileError={setProfileError}
          onLifecycleSuccess={() => void invalidateGoals()}
        />
        {profileError ? (
          <p className="text-sm text-danger">{profileError}</p>
        ) : null}

        {ownerReady ? (
          <PerformanceGoalsGoalsList
            search={search}
            statusFilter={statusFilter}
            onSearchChange={setSearch}
            onStatusFilterChange={setStatusFilter}
            loading={goalsQuery.isLoading}
            goals={filteredGoals}
            onViewGoal={setSelectedGoalId}
            onEditGoal={(id) => {
              setEditGoalId(id);
              setFormOpen(true);
            }}
            onCreateGoal={openCreateGoal}
          />
        ) : null}
      </div>

      <GoalDetailDrawer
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
        companyId={companyId}
        companyName={companyName}
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditGoalId(null);
        }}
        onSuccess={() => void invalidateGoals()}
        onWorkingProfileId={onProfileIdChange}
        initialScope={scope}
        initialOwnerId={scope === "COMPANY" ? companyId : entityId}
        editGoalId={editGoalId}
      />
    </div>
  );
}