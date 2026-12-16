import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, getApiErrorMessage } from "../../lib/api";
import { ExpectationsOwnerReadyGate } from "./ExpectationsOwnerReadyGate";
import { GoalModeBanner } from "./GoalModeBanner";
import { GoalDetailDrawer } from "./GoalDetailDrawer";
import { PerformanceGoalFormModal } from "./PerformanceGoalFormModal";
import { ExpectationsOwnerPanel } from "./ExpectationsOwnerPanel";
import { PerformanceGoalsGoalsList } from "./PerformanceGoalsGoalsList";
import type { GoalDefinition, OrgScope } from "./types";
import { useGoalsListProfile } from "./useGoalsListProfile";
import { PerformanceGoalAiWorkspace } from "./PerformanceGoalAiWorkspace";
import { useOrgEntityOptions } from "./useOrgEntityOptions";

type PerformanceGoalsTabProps = {
  companyId: string;
  companyName: string;
  scope: OrgScope;
  entityId: string;
  onScopeChange: (scope: OrgScope) => void;
  onEntityChange: (entityId: string) => void;
};

export function PerformanceGoalsTab({
  companyId,
  companyName,
  scope,
  entityId,
  onScopeChange,
  onEntityChange,
}: PerformanceGoalsTabProps) {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editGoalId, setEditGoalId] = useState<string | null>(null);
  const aiScope =
    scope === "POSITION" || scope === "JOB" ? scope : null;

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

  const { options: ownerOptions } = useOrgEntityOptions(
    companyId,
    scope,
    companyName,
    false,
  );
  const ownerTitle =
    ownerOptions.find((o) => o.id === entityId)?.label ?? entityId;

  const isAiOnlyOwner = Boolean(aiScope);
  const canAddGoal = !isAiOnlyOwner && ownerReady;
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

  const goalsError =
    goalsQuery.isError
      ? getApiErrorMessage(goalsQuery.error, "بارگذاری فهرست اهداف ناموفق بود.")
      : null;

  return (
    <div className="space-y-5">
      <section
        className="rounded-2xl border border-border bg-surface p-4 sm:p-5"
        aria-labelledby="goals-owner-step-title"
      >
        <p
          id="goals-owner-step-title"
          className="mb-3 text-xs font-semibold uppercase tracking-wide text-primary"
        >
          گام ۱ · انتخاب مالک هدف
        </p>
        <ExpectationsOwnerPanel
          companyId={companyId}
          companyName={companyName}
          panelMode="goals"
          scope={scope}
          entityId={entityId}
          onScopeChange={onScopeChange}
          onEntityChange={onEntityChange}
        />
      </section>

      {!ownerReady ? (
        <ExpectationsOwnerReadyGate scope={scope} panelMode="goals" />
      ) : null}

      {ownerReady ? (
        <GoalModeBanner scope={scope} ownerTitle={ownerTitle} />
      ) : null}

      {ownerReady && aiScope && entityId ? (
        <PerformanceGoalAiWorkspace
          key={`${aiScope}:${entityId}`}
          companyId={companyId}
          companyName={companyName}
          scope={aiScope}
          ownerId={entityId}
          ownerTitle={ownerTitle}
          onSaved={() => void invalidateGoals()}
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
            errorMessage={goalsError}
            goals={filteredGoals}
            showAddButton={canAddGoal}
            canManageRows={canManageGoals}
            onViewGoal={setSelectedGoalId}
            onEditGoal={(id) => {
              setEditGoalId(id);
              setFormOpen(true);
            }}
            onCreateGoal={openCreateGoal}
            listTitle={
              isAiOnlyOwner ? "گام ۴ · اهداف ذخیره‌شده" : "گام ۲ · اهداف تعریف‌شده"
            }
            emptyStateHint={
              isAiOnlyOwner
                ? "هنوز هدفی ذخیره نشده. از بخش هوش مصنوعی بالا تولید و ذخیره کنید."
                : undefined
            }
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
        editGoalId={editGoalId}
      />
    </div>
  );
}