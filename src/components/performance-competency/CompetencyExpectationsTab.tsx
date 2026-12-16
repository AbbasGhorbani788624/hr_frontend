import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import { ExpectationsOwnerPanel } from "./ExpectationsOwnerPanel";
import { CompetencyExpectationsList } from "./CompetencyExpectationsList";
import { CompetencyExpectationFormModal } from "./CompetencyExpectationFormModal";
import { buildCompetencyLinePayload } from "./competencyLineApi";
import { entityProfilesQueryKey } from "./entityProfileApi";
import {
  publishCompetencyProfileIfNeeded,
  resolveProfileForCompetencyMutation,
} from "./resolveCompetencyProfile";
import type { JunctionCompetencyLine, OrgScope } from "./types";
import { useGoalsListProfile } from "./useGoalsListProfile";
import { useEnrichedCompetencyLines } from "./useEnrichedCompetencyLines";
import type { EmployeeScopeOption } from "./EmployeeScopeSelector";
import { ExpectationsEmployeeSelectPanel } from "./ExpectationsEmployeeSelectPanel";
import { ExpectationsOwnerReadyGate } from "./ExpectationsOwnerReadyGate";
import { CompetencyContextBanner } from "./CompetencyContextBanner";
import { CompetencyAiExpectationsList } from "./CompetencyAiExpectationsList";
import { useOrgEntityOptions } from "./useOrgEntityOptions";

type CompetencyExpectationsTabProps = {
  companyId: string;
  companyName: string;
  scope: OrgScope;
  entityId: string;
  onScopeChange: (scope: OrgScope) => void;
  onEntityChange: (entityId: string) => void;
  selectedEmployees?: EmployeeScopeOption[];
  onEmployeeSelectionChange?: (employees: EmployeeScopeOption[]) => void;
  onBatchOwnersCompleted?: (employeeIds: string[]) => void;
};

export function CompetencyExpectationsTab({
  companyId,
  companyName,
  scope,
  entityId,
  onScopeChange,
  onEntityChange,
  selectedEmployees = [],
  onEmployeeSelectionChange = () => {},
  onBatchOwnersCompleted = () => {},
}: CompetencyExpectationsTabProps) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editCompetencyId, setEditCompetencyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const entityKey = scope === "COMPANY" ? companyId : entityId;
  const ownerReady = scope === "COMPANY" || Boolean(entityId);

  const { listProfile, profilesQuery } = useGoalsListProfile(
    companyId,
    scope,
    entityKey,
  );
  const { listProfile: aiListProfile } = useGoalsListProfile(
    companyId,
    scope,
    entityKey,
    "AI",
  );

  const linesQuery = useQuery({
    queryKey: ["company", companyId, "competency-lines", listProfile?.id],
    enabled: Boolean(listProfile?.id) && ownerReady,
    queryFn: async () =>
      (
        await api.get<{ success: true; data: JunctionCompetencyLine[] }>(
          `/companies/${encodeURIComponent(companyId)}/entity-profiles/${encodeURIComponent(listProfile!.id)}/competency-lines`,
        )
      ).data.data,
  });
  const aiLinesQuery = useQuery({
    queryKey: [
      "company",
      companyId,
      "competency-lines",
      "AI",
      aiListProfile?.id,
    ],
    enabled: Boolean(aiListProfile?.id) && ownerReady,
    queryFn: async () =>
      (
        await api.get<{ success: true; data: JunctionCompetencyLine[] }>(
          `/companies/${encodeURIComponent(companyId)}/entity-profiles/${encodeURIComponent(aiListProfile!.id)}/competency-lines`,
        )
      ).data.data,
  });

  const filteredLines = useMemo(() => {
    let rows = linesQuery.data ?? [];
    rows = rows.filter((r) => r.status === "ACTIVE" || r.status === "DRAFT");
    if (statusFilter === "ACTIVE" || statusFilter === "DRAFT") {
      rows = rows.filter((r) => r.status === statusFilter);
    }
    return rows;
  }, [linesQuery.data, statusFilter]);

  const { enriched, loading: enrichLoading } = useEnrichedCompetencyLines(
    companyId,
    scope,
    filteredLines,
  );
  const activeAiLines = useMemo(
    () => (aiLinesQuery.data ?? []).filter((line) => line.status === "ACTIVE"),
    [aiLinesQuery.data],
  );
  const { enriched: enrichedAiLines, loading: aiEnrichLoading } =
    useEnrichedCompetencyLines(companyId, scope, activeAiLines);

  const displayLines = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return enriched;
    return enriched.filter((row) =>
      row.competencyName.toLowerCase().includes(q),
    );
  }, [enriched, search]);

  const listError = linesQuery.isError
    ? getApiErrorMessage(
        linesQuery.error,
        "بارگذاری شایستگی‌های مدیر انجام نشد.",
      )
    : null;

  const aiListError = aiLinesQuery.isError
    ? getApiErrorMessage(
        aiLinesQuery.error,
        "بارگذاری شایستگی‌های AI انجام نشد.",
      )
    : null;

  const { options: ownerOptions } = useOrgEntityOptions(
    companyId,
    scope,
    companyName,
    false,
  );
  const ownerTitle = (() => {
    if (scope === "COMPANY") return companyName;
    if (scope === "EMPLOYEE") {
      return (
        selectedEmployees.find((e) => e.id === entityId)?.name ?? entityId
      );
    }
    return ownerOptions.find((o) => o.id === entityId)?.label ?? entityId;
  })();

  const showEmployeePanel = scope === "EMPLOYEE";
  const employeeActivePending = scope === "EMPLOYEE" && !entityId;

  const canAddExpectation =
    ownerReady && (scope !== "EMPLOYEE" || selectedEmployees.length > 0);
  const canManageExpectations = ownerReady;

  const afterPersist = async () => {
    await profilesQuery.refetch();
    await queryClient.invalidateQueries({
      queryKey: entityProfilesQueryKey(companyId, scope, entityKey),
    });
    await refresh();
  };

  const refresh = async () => {
    await linesQuery.refetch();
    await queryClient.invalidateQueries({
      queryKey: ["company", companyId, "competency-expectations-coverage"],
    });
  };

  const openAddModal = () => {
    setEditCompetencyId(null);
    setFormOpen(true);
  };

  const removeMutation = useMutation({
    mutationFn: async (competencyId: string) => {
      const ownerKey = scope === "COMPANY" ? companyId : entityKey;
      const { profileId: writeId, needsApply } =
        await resolveProfileForCompetencyMutation(companyId, scope, ownerKey);
      const existing = (
        await api.get<{ success: true; data: JunctionCompetencyLine[] }>(
          `/companies/${encodeURIComponent(companyId)}/entity-profiles/${encodeURIComponent(writeId)}/competency-lines`,
        )
      ).data.data;
      const next = existing
        .filter((l) => l.competencyId !== competencyId)
        .map((l) => buildCompetencyLinePayload(scope, l));
      await api.put(
        `/companies/${encodeURIComponent(companyId)}/entity-profiles/${encodeURIComponent(writeId)}/competency-lines`,
        { competencies: next },
      );
      await publishCompetencyProfileIfNeeded(companyId, writeId, needsApply);
    },
    onSuccess: async () => {
      toast.success("شایستگی مدیر از این مالک حذف شد.");
      setDeleteTarget(null);
      await afterPersist();
    },
    onError: (e) => toast.error(getApiErrorMessage(e, "حذف ناموفق بود.")),
  });

  const listStepTitle =
    scope === "EMPLOYEE"
      ? "گام ۳ · شایستگی‌های مدیر برای کارمند فعال"
      : "گام ۲ · شایستگی‌های مدیر";

  return (
    <div className="space-y-5">
      <section
        className="rounded-2xl border border-border bg-surface p-4 sm:p-5"
        aria-labelledby="competency-owner-step-title"
      >
        <p
          id="competency-owner-step-title"
          className="mb-3 text-xs font-semibold uppercase tracking-wide text-primary"
        >
          گام ۱ · انتخاب مالک شایستگی
        </p>
        <ExpectationsOwnerPanel
          companyId={companyId}
          companyName={companyName}
          panelMode="competency"
          scope={scope}
          entityId={entityId}
          onScopeChange={onScopeChange}
          onEntityChange={onEntityChange}
        />
      </section>

      {!ownerReady && scope !== "EMPLOYEE" ? (
        <ExpectationsOwnerReadyGate scope={scope} panelMode="competency" />
      ) : null}

      {showEmployeePanel ? (
        <ExpectationsEmployeeSelectPanel
          companyId={companyId}
          selectedEmployees={selectedEmployees}
          activeEmployeeId={entityId}
          onSelectionChange={onEmployeeSelectionChange}
          onActiveEmployeeChange={onEntityChange}
        />
      ) : null}

      {employeeActivePending ? (
        <ExpectationsOwnerReadyGate
          scope={scope}
          panelMode="competency"
          employeeStepPending
        />
      ) : null}

      {ownerReady ? (
        <CompetencyContextBanner scope={scope} ownerTitle={ownerTitle} />
      ) : null}

      {ownerReady ? (
        <div className="space-y-5 rounded-2xl border border-border bg-surface p-4 sm:p-5">
          <CompetencyExpectationsList
            search={search}
            statusFilter={statusFilter}
            onSearchChange={setSearch}
            onStatusFilterChange={setStatusFilter}
            loading={linesQuery.isLoading || enrichLoading}
            errorMessage={listError}
            lines={displayLines}
            totalBeforeSearch={enriched.length}
            showAddButton={canAddExpectation}
            canManageRows={canManageExpectations}
            listTitle={listStepTitle}
            emptyStateHint={
              scope === "EMPLOYEE" && selectedEmployees.length === 0
                ? "ابتدا حداقل یک کارمند در گام ۲ انتخاب کنید تا بتوانید شایستگی اضافه کنید."
                : undefined
            }
            onCreate={openAddModal}
            onEdit={(id) => {
              setEditCompetencyId(id);
              setFormOpen(true);
            }}
            onRemove={(id) => setDeleteTarget(id)}
          />

          <div className="border-t border-border pt-5">
            <CompetencyAiExpectationsList
              loading={aiLinesQuery.isLoading || aiEnrichLoading}
              errorMessage={aiListError}
              lines={enrichedAiLines}
            />
          </div>
        </div>
      ) : null}

      <CompetencyExpectationFormModal
        key={`${scope}:${entityKey}:${editCompetencyId ?? "new"}:${formOpen ? "open" : "closed"}`}
        companyId={companyId}
        companyName={companyName}
        isOpen={formOpen}
        lockOwner
        scope={scope}
        ownerId={scope === "COMPANY" ? companyId : entityKey}
        selectedEmployeeTargets={
          scope === "EMPLOYEE" && !editCompetencyId ? selectedEmployees : []
        }
        onBatchOwnersCompleted={onBatchOwnersCompleted}
        onClose={() => {
          setFormOpen(false);
          setEditCompetencyId(null);
        }}
        onSuccess={() => void afterPersist()}
        editCompetencyId={editCompetencyId}
        existingCompetencyIds={(linesQuery.data ?? []).map(
          (l) => l.competencyId,
        )}
        editInitialLine={
          editCompetencyId
            ? ((linesQuery.data ?? []).find(
                (l) => l.competencyId === editCompetencyId,
              ) ?? null)
            : null
        }
      />

      <Modal
        isOpen={Boolean(deleteTarget)}
        title="حذف شایستگی مدیر"
        description="این شایستگی از مالک انتخاب‌شده حذف می‌شود. شایستگی در بانک مرکزی باقی می‌ماند."
        onClose={() => !removeMutation.isPending && setDeleteTarget(null)}
        footer={
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="rounded-lg border border-border px-4 py-2 text-sm"
            >
              انصراف
            </Button>
            <Button
              type="button"
              onClick={() =>
                deleteTarget && removeMutation.mutate(deleteTarget)
              }
              className="rounded-lg bg-danger px-4 py-2 text-sm text-white"
            >
              حذف شایستگی
            </Button>
          </div>
        }
      >
        <p className="text-sm text-text-secondary">
          فقط شایستگی مدیر برای همین مالک حذف می‌شود؛ داده‌های AI تغییر
          نمی‌کنند.
        </p>
      </Modal>
    </div>
  );
}
