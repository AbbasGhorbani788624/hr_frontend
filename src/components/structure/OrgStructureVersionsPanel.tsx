import { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import type {
  OrgStructureVersionContent,
  OrgStructureVersionListResponse,
  OrgStructureVersionMeta,
} from "../../lib/orgStructureVersionTypes";
import { useDebouncedSearch } from "../../hooks/useDebouncedSearch";
import { ActivateOrgStructureVersionDialog } from "./versions/ActivateOrgStructureVersionDialog";
import { VersionListTable } from "./versions/VersionListTable";
import { useOrgStructureVersionWorkflowCapabilities } from "../../hooks/useOrgStructureVersionWorkflowCapabilities";
import { VersionCompanyPointersBanner } from "./versions/VersionCompanyPointersBanner";
import { RestorePreviewConflicts } from "./versions/RestorePreviewConflicts";
import type { OrgStructureRestorePreview } from "../../lib/orgStructureVersionTypes";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import { Button } from "../ui/Button";
import { SearchableListSelect } from "../ui/SearchableListSelect";
import { VersionSnapshotReadOnlyView } from "./versions/VersionSnapshotReadOnlyView";
import { VersionDiffDisplay, type VersionCompareResult } from "./versions/VersionDiffDisplay";
import { VersionCreateChooserSection } from "./versions/VersionCreateChooserSection";
import { VersionDraftEditorPanel } from "./versions/VersionDraftEditorPanel";
import { VersionWorkflowSection } from "./versions/VersionWorkflowSection";
import type { StructureStepId } from "./structureStepSearchParams";

type PanelMode = "list" | "view" | "compare" | "restore" | "create" | "workflow" | "draft";

const panelModeFromParam = (value: string | null): PanelMode | null => {
  if (
    value === "list" ||
    value === "view" ||
    value === "compare" ||
    value === "restore" ||
    value === "create" ||
    value === "workflow" ||
    value === "draft"
  ) {
    return value === "list" ? "list" : value;
  }
  return null;
};

export function OrgStructureVersionsPanel({
  companyId,
  companyName,
}: {
  companyId: string;
  companyName: string;
}) {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mode, setMode] = useState<PanelMode>(() => {
    const fromUrl = panelModeFromParam(searchParams.get("panel"));
    return fromUrl && fromUrl !== "list" ? fromUrl : "list";
  });
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(
    () => searchParams.get("versionId") || null,
  );
  const [compareLeft, setCompareLeft] = useState<string>("");
  const [compareRight, setCompareRight] = useState<string>("");
  const [restoreTitle, setRestoreTitle] = useState("");
  const [restoreDescription, setRestoreDescription] = useState("");
  const [listPage, setListPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const [companyRoleFilter, setCompanyRoleFilter] = useState("");
  const [activateTarget, setActivateTarget] = useState<OrgStructureVersionMeta | null>(null);
  const {
    draft: searchDraft,
    setDraft: setSearchDraft,
    query: listSearch,
    clear: clearListSearch,
  } = useDebouncedSearch({
    onQueryChange: () => setListPage(1),
  });

  const listQuery = useQuery({
    queryKey: [
      "company",
      companyId,
      "org-structure-versions",
      listPage,
      listSearch,
      statusFilter,
      companyRoleFilter,
    ],
    queryFn: async () =>
      (
        await api.get<{ success: true; data: OrgStructureVersionListResponse }>(
          `/companies/${encodeURIComponent(companyId)}/org-structure/versions`,
          {
            params: {
              page: listPage,
              pageSize: 20,
              search: listSearch || undefined,
              status: statusFilter || undefined,
              companyRole: companyRoleFilter || undefined,
            },
          },
        )
      ).data.data,
  });

  const compareOptionsQuery = useQuery({
    queryKey: ["company", companyId, "org-structure-versions", "compare-options"],
    enabled: mode === "compare",
    queryFn: async () =>
      (
        await api.get<{ success: true; data: OrgStructureVersionListResponse }>(
          `/companies/${encodeURIComponent(companyId)}/org-structure/versions`,
          { params: { page: 1, pageSize: 100 } },
        )
      ).data.data,
  });

  const capabilitiesQuery = useOrgStructureVersionWorkflowCapabilities(companyId);

  const workflowCapsReady = capabilitiesQuery.isSuccess;
  const workflowCaps = workflowCapsReady ? capabilitiesQuery.data : null;
  const workflowCapsError = capabilitiesQuery.isError
    ? getApiErrorMessage(
        capabilitiesQuery.error,
        "بارگذاری مجوزهای گردش کار نسخه‌ها ناموفق بود. اقدامات حساس تا رفع مشکل نمایش داده نمی‌شوند.",
      )
    : null;
  const canCreateVersion = Boolean(workflowCapsReady && workflowCaps?.canCreate);
  const canEditDraft = canCreateVersion;
  const canActivateVersion = Boolean(workflowCapsReady && workflowCaps?.canActivate);

  const versions = listQuery.data?.versions ?? [];
  const listMeta = listQuery.data?.meta ?? {
    page: listPage,
    pageSize: 20,
    total: versions.length,
    totalPages: 1,
  };
  const compareVersionOptions = compareOptionsQuery.data?.versions ?? versions;

  const hasListFilters = Boolean(listSearch || statusFilter || companyRoleFilter);

  const clearListFilters = () => {
    clearListSearch();
    setStatusFilter("");
    setCompanyRoleFilter("");
    setListPage(1);
  };

  const baseVersionById = useMemo(() => {
    const map = new Map<string, OrgStructureVersionMeta>();
    for (const v of versions) {
      map.set(v.id, v);
    }
    return map;
  }, [versions]);

  const syncPanelUrl = useCallback(
    (nextMode: PanelMode, versionId: string | null) => {
      const next = new URLSearchParams(searchParams);
      if (nextMode === "list") {
        next.delete("panel");
        next.delete("versionId");
      } else {
        next.set("panel", nextMode);
        if (versionId) {
          next.set("versionId", versionId);
        } else {
          next.delete("versionId");
        }
      }
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const selectedVersionMetaQuery = useQuery({
    queryKey: ["company", companyId, "org-structure-version-meta", selectedVersionId],
    enabled:
      Boolean(selectedVersionId) &&
      mode !== "list" &&
      !versions.some((v) => v.id === selectedVersionId),
    queryFn: async () =>
      (
        await api.get<{ success: true; data: OrgStructureVersionMeta }>(
          `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(selectedVersionId!)}`,
        )
      ).data.data,
  });

  const setPanel = useCallback(
    (nextMode: PanelMode, versionId: string | null = selectedVersionId) => {
      setMode(nextMode);
      setSelectedVersionId(versionId);
      syncPanelUrl(nextMode, versionId);
    },
    [selectedVersionId, syncPanelUrl],
  );

  const selectedMeta = useMemo(() => {
    if (!selectedVersionId) {
      return null;
    }
    return (
      versions.find((v) => v.id === selectedVersionId) ??
      selectedVersionMetaQuery.data ??
      null
    );
  }, [selectedVersionId, versions, selectedVersionMetaQuery.data]);

  const baseVersionLabel = useMemo(() => {
    if (!selectedMeta?.baseVersionId) {
      return null;
    }
    const base =
      versions.find((v) => v.id === selectedMeta.baseVersionId) ??
      compareVersionOptions.find((v) => v.id === selectedMeta.baseVersionId);
    return base
      ? `نسخه ${toFarsiNumber(String(base.versionNumber))} — ${base.title}`
      : null;
  }, [selectedMeta, versions, compareVersionOptions]);

  const contentQuery = useQuery({
    queryKey: ["company", companyId, "org-structure-version-content", selectedVersionId],
    enabled: Boolean(selectedVersionId) && (mode === "view" || mode === "restore"),
    queryFn: async () =>
      (
        await api.get<{ success: true; data: OrgStructureVersionContent }>(
          `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(selectedVersionId!)}/content`,
        )
      ).data.data,
  });

  const restorePreviewQuery = useQuery({
    queryKey: ["company", companyId, "org-structure-restore-preview", selectedVersionId],
    enabled: mode === "restore" && Boolean(selectedVersionId),
    queryFn: async () =>
      (
        await api.get<{ success: true; data: OrgStructureRestorePreview }>(
          `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(selectedVersionId!)}/restore-preview`,
        )
      ).data.data,
  });

  const compareQuery = useQuery({
    queryKey: [
      "company",
      companyId,
      "org-structure-version-compare",
      compareLeft,
      compareRight,
    ],
    enabled: mode === "compare" && Boolean(compareLeft) && Boolean(compareRight),
    queryFn: async () =>
      (
        await api.get<{ success: true; data: VersionCompareResult }>(
          `/companies/${encodeURIComponent(companyId)}/org-structure/versions/compare`,
          { params: { leftVersionId: compareLeft, rightVersionId: compareRight } },
        )
      ).data.data,
  });

  const compareNewerVersionId = useMemo(() => {
    if (!compareQuery.data || !compareLeft || !compareRight) {
      return undefined;
    }
    const newerNum =
      compareQuery.data.compareOrientation?.newerVersionNumber ??
      Math.max(
        compareQuery.data.leftVersion.versionNumber,
        compareQuery.data.rightVersion.versionNumber,
      );
    const leftMeta = compareVersionOptions.find((v) => v.id === compareLeft);
    const rightMeta = compareVersionOptions.find((v) => v.id === compareRight);
    if (leftMeta?.versionNumber === newerNum) {
      return compareLeft;
    }
    if (rightMeta?.versionNumber === newerNum) {
      return compareRight;
    }
    return undefined;
  }, [compareQuery.data, compareLeft, compareRight, compareVersionOptions]);

  const restoreMutation = useMutation({
    mutationFn: async () => {
      if (!selectedVersionId || !restoreTitle.trim()) {
        throw new Error("عنوان نسخه جدید الزامی است");
      }
      return (
        await api.post<{ success: true; data: OrgStructureVersionMeta }>(
          `/companies/${encodeURIComponent(companyId)}/org-structure/versions/from-base/${encodeURIComponent(selectedVersionId)}`,
          {
            title: restoreTitle.trim(),
            description: restoreDescription.trim() || null,
          },
        )
      ).data.data;
    },
    onSuccess: async (created) => {
      await queryClient.invalidateQueries({
        queryKey: ["company", companyId, "org-structure-versions"],
      });
      setSelectedVersionId(created.id);
      setPanel("workflow", created.id);
      setRestoreTitle("");
      setRestoreDescription("");
    },
  });

  const openView = (id: string) => {
    setPanel("view", id);
  };

  const openWorkflow = (id: string) => {
    setPanel("workflow", id);
  };

  const [draftInitialStep, setDraftInitialStep] = useState<StructureStepId | undefined>();

  const openDraft = (id: string, step?: StructureStepId) => {
    setDraftInitialStep(step);
    setPanel("draft", id);
  };

  const openRestore = (v: OrgStructureVersionMeta) => {
    setRestoreTitle(`اصلاح از نسخه ${v.versionNumber} — ${v.title}`);
    setRestoreDescription(
      `نسخه پیشنهادی جدید با همان محتوای ثبت‌شده نسخه ${v.versionNumber}. ساختار عملیاتی شرکت تا عملیاتی‌سازی تغییر نمی‌کند.`,
    );
    setPanel("restore", v.id);
  };

  if (listQuery.isLoading) {
    return (
      <div className="flex items-center gap-2 p-8 text-sm text-text-secondary">
        <LoaderCircle className="size-5 animate-spin" />
        در حال بارگذاری تاریخچه نسخه‌ها…
      </div>
    );
  }

  if (listQuery.isError) {
    return (
      <p className="rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger">
        {getApiErrorMessage(listQuery.error, "بارگذاری تاریخچه ناموفق بود.")}
      </p>
    );
  }

  if (mode === "view" && selectedMeta && contentQuery.data) {
    return (
      <VersionSnapshotReadOnlyView
        version={selectedMeta}
        content={contentQuery.data}
        companyName={companyName}
        baseVersionLabel={baseVersionLabel}
        onBack={() => setPanel("list", null)}
      />
    );
  }

  if (mode === "draft" && selectedMeta) {
    if (!canEditDraft) {
      return (
        <section className="space-y-3 rounded-2xl border border-warning/30 bg-warning/5 p-4 text-sm">
          <p>ویرایش پیش‌نویس فقط برای کاربران با مجوز ثبت/ویرایش ساختار سازمانی ممکن است.</p>
          <Button
            type="button"
            variant="secondary"
            onClick={() => setPanel("list", null)}
          >
            بازگشت به فهرست
          </Button>
        </section>
      );
    }
    return (
      <VersionDraftEditorPanel
        companyId={companyId}
        companyName={companyName}
        version={selectedMeta}
        baseVersionLabel={baseVersionLabel}
        canManageDraft={canEditDraft}
        initialStep={draftInitialStep}
        onBack={() => {
          setDraftInitialStep(undefined);
          setPanel("list", null);
        }}
        onOpenWorkflow={() => openWorkflow(selectedMeta.id)}
      />
    );
  }

  if (mode === "workflow" && selectedMeta) {
    const baseVersionNumber = selectedMeta.baseVersionId
      ? (versions.find((v) => v.id === selectedMeta.baseVersionId)?.versionNumber ?? null)
      : null;
    return (
      <VersionWorkflowSection
        companyId={companyId}
        version={selectedMeta}
        operationalVersionId={listQuery.data?.operationalVersionId ?? null}
        operationalVersion={
          listQuery.data?.operationalVersionId
            ? (versions.find((v) => v.id === listQuery.data?.operationalVersionId) ?? null)
            : null
        }
        baseVersionLabel={baseVersionLabel}
        baseVersionNumber={baseVersionNumber}
        capabilities={workflowCaps}
        workflowCapabilitiesReady={workflowCapsReady}
        workflowCapabilitiesLoading={capabilitiesQuery.isLoading}
        workflowCapabilitiesError={workflowCapsError}
        onBack={() => setPanel("list", null)}
        onViewSnapshot={() => openView(selectedMeta.id)}
        onOpenDraft={
          selectedMeta.status === "PROPOSED" && canEditDraft
            ? (step) => openDraft(selectedMeta.id, step)
            : undefined
        }
        onCreateVersionFromThis={
          canCreateVersion ? () => openRestore(selectedMeta) : undefined
        }
        onReturnedForCorrection={() => {
          if (canEditDraft) {
            openDraft(selectedMeta.id);
          } else {
            setPanel("workflow", selectedMeta.id);
          }
        }}
        onVersionDeleted={() => setPanel("list", null)}
      />
    );
  }

  if (mode === "view" && selectedMeta && contentQuery.isLoading) {
    return (
      <div className="flex items-center gap-2 p-8 text-sm text-text-secondary">
        <LoaderCircle className="size-5 animate-spin" />
        بارگذاری Snapshot نسخه…
      </div>
    );
  }

  if (mode === "view" && selectedMeta && contentQuery.isError) {
    return (
      <section className="space-y-3 rounded-2xl border border-danger/30 bg-danger/5 p-4">
        <p className="text-sm text-danger">
          {getApiErrorMessage(contentQuery.error, "بارگذاری Snapshot ناموفق بود.")}
        </p>
        <Button
          type="button"
          variant="secondary"
          onClick={() => setPanel("list", null)}
        >
          بازگشت به فهرست
        </Button>
      </section>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-text-secondary">
      </p>

      {mode === "create" ? (
        capabilitiesQuery.isLoading && !workflowCapsReady ? (
          <VersionPanelLoading label="در حال بارگذاری مجوزهای گردش کار…" />
        ) : !workflowCapsReady ? (
          <section className="space-y-3 rounded-2xl border border-danger/30 bg-danger/5 p-4">
            <p className="text-sm text-danger">
              {workflowCapsError ??
                "بارگذاری مجوزهای گردش کار ناموفق بود. ثبت نسخه جدید در دسترس نیست."}
            </p>
            <Button type="button" variant="secondary" onClick={() => setPanel("list", null)}>
              بازگشت به فهرست
            </Button>
          </section>
        ) : canCreateVersion ? (
          <VersionCreateChooserSection
            companyId={companyId}
            onCancel={() => setPanel("list", null)}
            onCreated={(version, options) => {
              const openDraftAfterCreate = Boolean(options?.openDraft && canEditDraft);
              setPanel(openDraftAfterCreate ? "draft" : "workflow", version.id);
            }}
          />
        ) : (
          <section className="space-y-3 rounded-2xl border border-border bg-surface p-4">
            <p className="text-sm text-text-secondary">
              مجوز ثبت نسخه پیشنهادی از ساختار جاری را ندارید.
            </p>
            <Button type="button" variant="secondary" onClick={() => setPanel("list", null)}>
              بازگشت به فهرست
            </Button>
          </section>
        )
      ) : null}

      {mode === "list" ? (
        <>
          <VersionCompanyPointersBanner
            versions={versions}
            publishedVersionId={listQuery.data?.publishedVersionId ?? null}
            operationalVersionId={listQuery.data?.operationalVersionId ?? null}
          />

          {workflowCapsError ? (
            <p className="rounded-xl border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger">
              {workflowCapsError}
            </p>
          ) : null}

          <div className="flex flex-wrap gap-2">
            {canCreateVersion ? (
              <Button type="button" variant="primary" onClick={() => setPanel("create", null)}>
                نسخه پیشنهادی جدید
              </Button>
            ) : null}
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setPanel("compare", null);
                const opts = compareVersionOptions.length ? compareVersionOptions : versions;
                if (opts[0]) {
                  setCompareRight(opts[0].id);
                }
                if (opts[1]) {
                  setCompareLeft(opts[1].id);
                }
              }}
              disabled={(listMeta.total ?? versions.length) < 2}
            >
              مقایسه دو نسخه
            </Button>
          </div>

          <VersionListTable
            versions={versions}
            meta={listMeta}
            publishedVersionId={listQuery.data?.publishedVersionId ?? null}
            operationalVersionId={listQuery.data?.operationalVersionId ?? null}
            canCreateFromBase={canCreateVersion}
            canEditDraft={canEditDraft}
            loading={listQuery.isFetching}
            searchDraft={searchDraft}
            onSearchChange={setSearchDraft}
            statusFilter={statusFilter}
            onStatusFilterChange={(value) => {
              setStatusFilter(value);
              setListPage(1);
            }}
            companyRoleFilter={companyRoleFilter}
            onCompanyRoleFilterChange={(value) => {
              setCompanyRoleFilter(value);
              setListPage(1);
            }}
            onClearFilters={clearListFilters}
            hasActiveFilters={hasListFilters}
            page={listPage}
            onPageChange={setListPage}
            onContinueDraft={openDraft}
            onView={openView}
            onWorkflow={openWorkflow}
            onRestore={openRestore}
            canActivate={canActivateVersion}
            onActivate={setActivateTarget}
            baseVersionById={baseVersionById}
          />

          <ActivateOrgStructureVersionDialog
            companyId={companyId}
            targetVersion={activateTarget}
            currentOperationalVersion={
              listQuery.data?.operationalVersionId
                ? (versions.find((v) => v.id === listQuery.data?.operationalVersionId) ?? null)
                : null
            }
            isOpen={Boolean(activateTarget)}
            onClose={() => setActivateTarget(null)}
            onActivated={async () => {
              await listQuery.refetch();
              await queryClient.invalidateQueries({
                queryKey: ["company", companyId, "org-structure-version-capabilities"],
              });
            }}
          />
        </>
      ) : null}

      {mode === "compare" ? (
        <section className="space-y-3 rounded-2xl border border-border bg-surface p-4">
          <button
            type="button"
            className="text-sm font-semibold text-primary"
            onClick={() => setPanel("list", null)}
          >
            ← بازگشت به فهرست
          </button>
          <CompareVersionSelectors
            versions={compareVersionOptions}
            compareLeft={compareLeft}
            compareRight={compareRight}
            onLeft={setCompareLeft}
            onRight={setCompareRight}
          />
          {compareQuery.isLoading ? (
            <VersionPanelLoading />
          ) : compareQuery.isError ? (
            <p className="text-sm text-danger">
              {getApiErrorMessage(compareQuery.error, "مقایسه ناموفق بود.")}
            </p>
          ) : compareQuery.data ? (
            <VersionDiffDisplay
              diff={compareQuery.data}
              newerVersionId={compareNewerVersionId}
              onOpenVersionSnapshot={(versionId) => setPanel("view", versionId)}
            />
          ) : (
            <p className="text-sm text-text-secondary">دو نسخه را انتخاب کنید.</p>
          )}
        </section>
      ) : null}

      {mode === "restore" && selectedMeta ? (
        <section className="space-y-3 rounded-2xl border border-border bg-surface p-4">
          <button
            type="button"
            className="text-sm font-semibold text-primary"
            onClick={() => setPanel("list", null)}
          >
            ← بازگشت
          </button>
          <h3 className="text-base font-bold text-text-primary">
            مبنای نسخه جدید از نسخه{" "}
            {toFarsiNumber(String(selectedMeta.versionNumber))}
          </h3>
          {restorePreviewQuery.isLoading ? (
            <VersionPanelLoading />
          ) : restorePreviewQuery.data ? (
            <>
              <p className="text-sm text-text-secondary">{restorePreviewQuery.data.note}</p>
              <p className="text-xs text-text-secondary">
                مبنای بازیابی: نسخه{" "}
                {toFarsiNumber(String(restorePreviewQuery.data.baseVersion.versionNumber))}{" "}
                «{restorePreviewQuery.data.baseVersion.title}»
              </p>
              <RestorePreviewConflicts
                blocking={restorePreviewQuery.data.blocking ?? []}
                warnings={restorePreviewQuery.data.warnings ?? []}
                information={restorePreviewQuery.data.information ?? []}
              />
              {!restorePreviewQuery.data.canCreateProposedVersion ? (
                <p className="rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger">
                  به‌دلیل تعارض‌های توقف، تا رفع آن‌ها امکان ایجاد نسخه پیشنهادی نیست.
                </p>
              ) : restorePreviewQuery.data.hasWarnings ? (
                <p className="rounded-lg border border-warning/30 bg-warning/5 px-3 py-2 text-sm text-warning">
                  هشدارها را مطالعه کنید؛ با تأیید خود می‌توانید نسخه پیشنهادی بسازید. تصویب و
                  انتشار همچنان پیش‌پرواز جداگانه دارند.
                </p>
              ) : null}
            </>
          ) : null}
          <label className="block text-sm font-medium text-text-primary">
            عنوان نسخه جدید
            <input
              className="mt-1 w-full rounded-xl border border-border bg-input px-3 py-2 text-sm"
              value={restoreTitle}
              onChange={(e) => setRestoreTitle(e.target.value)}
            />
          </label>
          <label className="block text-sm font-medium text-text-primary">
            توضیحات
            <textarea
              className="mt-1 w-full rounded-xl border border-border bg-input px-3 py-2 text-sm"
              rows={3}
              value={restoreDescription}
              onChange={(e) => setRestoreDescription(e.target.value)}
            />
          </label>
          {restoreMutation.isError ? (
            <p className="text-sm text-danger">
              {getApiErrorMessage(restoreMutation.error, "ایجاد نسخه ناموفق بود.")}
            </p>
          ) : null}
          {restoreMutation.isSuccess ? (
            <p className="text-sm text-success">
              نسخه پیشنهادی ایجاد شد. از فهرست می‌توانید آن را تصویب و منتشر کنید.
            </p>
          ) : null}
          {!canCreateVersion ? (
            <p className="text-sm text-text-secondary">
              {workflowCapsError
                ? "به‌دلیل خطا در بارگذاری مجوزها امکان ایجاد نسخه از این صفحه نیست."
                : "مجوز ایجاد نسخه پیشنهادی از Snapshot را ندارید."}
            </p>
          ) : (
            <Button
              type="button"
              variant="primary"
              disabled={
                restoreMutation.isPending ||
                !restoreTitle.trim() ||
                restorePreviewQuery.data?.canCreateProposedVersion === false
              }
              onClick={() => restoreMutation.mutate()}
            >
              {restoreMutation.isPending ? "در حال ثبت…" : "ایجاد نسخه پیشنهادی از این Snapshot"}
            </Button>
          )}
        </section>
      ) : null}
    </div>
  );
}

function CompareVersionSelectors({
  versions,
  compareLeft,
  compareRight,
  onLeft,
  onRight,
}: {
  versions: OrgStructureVersionMeta[];
  compareLeft: string;
  compareRight: string;
  onLeft: (v: string) => void;
  onRight: (v: string) => void;
}) {
  const label = (id: string) => {
    const v = versions.find((row) => row.id === id);
    return v
      ? `نسخه ${toFarsiNumber(String(v.versionNumber))} — ${v.title}`
      : "";
  };
  const versionOptions = versions.map((v) => ({
    id: v.id,
    label: label(v.id),
  }));
  return (
    <div className="space-y-2">
      <p className="text-xs text-text-secondary">
        جهت نمایش تغییرات همیشه بر اساس شماره نسخه (قدیمی‌تر → جدیدتر) است، حتی اگر
        ترتیب انتخاب معکوس باشد.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
      <label className="text-sm">
        نسخه قدیمی‌تر (مبدا)
        <div className="mt-1">
          <SearchableListSelect
            options={versionOptions}
            value={compareLeft}
            selectedLabel={compareLeft ? label(compareLeft) : undefined}
            emptyLabel="انتخاب کنید"
            searchPlaceholder="جستجو عنوان نسخه…"
            className="h-10"
            onChange={(id) => onLeft(id)}
          />
        </div>
      </label>
      <label className="text-sm">
        نسخه جدیدتر (مقصد)
        <div className="mt-1">
          <SearchableListSelect
            options={versionOptions}
            value={compareRight}
            selectedLabel={compareRight ? label(compareRight) : undefined}
            emptyLabel="انتخاب کنید"
            searchPlaceholder="جستجو عنوان نسخه…"
            className="h-10"
            onChange={(id) => onRight(id)}
          />
        </div>
      </label>
      </div>
    </div>
  );
}

function VersionPanelLoading({ label = "در حال پردازش…" }: { label?: string }) {
  return (
    <div className="flex items-center gap-2 text-sm text-text-secondary">
      <LoaderCircle className="size-4 animate-spin" />
      {label}
    </div>
  );
}
