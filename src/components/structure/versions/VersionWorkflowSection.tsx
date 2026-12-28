import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, getApiErrorMessage } from "../../../lib/api";
import {
  buildOrgStructureVersionTimeline,
  type OrgStructureOperationalActivationItem,
  type OrgStructureVersionStatusHistoryItem,
} from "../../../lib/buildOrgStructureVersionTimeline";
import type {
  OrgStructurePublishPreflight,
  OrgStructureVersionActivateResult,
  OrgStructureVersionMeta,
  OrgStructureVersionPublishResult,
  OrgStructureVersionWorkflowCapabilities,
} from "../../../lib/orgStructureVersionTypes";
import { VersionHistoryTimeline } from "./VersionHistoryTimeline";
import { VersionOperationalActivationsSection } from "./VersionOperationalActivationsSection";
import {
  orgStructureVersionSourceLabel,
  orgStructureVersionStatusLabel,
  versionOperationalBadgeLabel,
  versionStatusClass,
} from "../../../lib/orgStructureVersionLabels";
import { formatPersianDate } from "../../../utils/persianDate";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";
import { Button } from "../../ui/Button";
import { PublishPreflightDisplay } from "./PublishPreflightDisplay";
import {
  canEnableActivateAction,
  canEnablePublishAction,
  formatOrgStructureActivationError,
  isPreflightCheckboxDisabled,
} from "../../../lib/orgStructureVersionWorkflowUi";
import { calendarTodayIso } from "../../../utils/calendarToday";
import { isOrgStructureEffectiveFromFuture } from "../../../lib/orgStructureVersionLabels";
import { VersionDraftMetaLifecycleSection } from "./draft/VersionDraftMetaLifecycleSection";

export function VersionWorkflowSection({
  companyId,
  version,
  baseVersionLabel,
  baseVersionNumber,
  capabilities,
  workflowCapabilitiesReady,
  workflowCapabilitiesLoading,
  workflowCapabilitiesError,
  onBack,
  onViewSnapshot,
  onOpenDraft,
  onVersionDeleted,
}: {
  companyId: string;
  version: OrgStructureVersionMeta;
  baseVersionLabel: string | null;
  baseVersionNumber: number | null;
  capabilities: OrgStructureVersionWorkflowCapabilities | null;
  workflowCapabilitiesReady: boolean;
  workflowCapabilitiesLoading: boolean;
  workflowCapabilitiesError: string | null;
  onBack: () => void;
  onViewSnapshot: () => void;
  onOpenDraft?: () => void;
  onVersionDeleted?: () => void;
}) {
  const queryClient = useQueryClient();
  const decreeTodayMax = calendarTodayIso();
  const [effectiveFrom, setEffectiveFrom] = useState(() =>
    version.validFrom ?? decreeTodayMax,
  );
  const approveDateInFuture = isOrgStructureEffectiveFromFuture(
    effectiveFrom,
    decreeTodayMax,
  );
  const [resolutionReference, setResolutionReference] = useState(
    version.resolutionReference ?? "",
  );
  const [approvalNote, setApprovalNote] = useState(version.approvalNote ?? "");
  const [publishConfirm, setPublishConfirm] = useState(false);
  const [activateConfirm, setActivateConfirm] = useState(false);
  const [reapplyConfirm, setReapplyConfirm] = useState(false);

  const isActivatable =
    version.status === "PUBLISHED" || version.status === "SUPERSEDED";

  const canApprove = Boolean(workflowCapabilitiesReady && capabilities?.canApprove);
  const canPublish = Boolean(workflowCapabilitiesReady && capabilities?.canPublish);
  const canActivate = Boolean(workflowCapabilitiesReady && capabilities?.canActivate);
  const canManageDraft = Boolean(workflowCapabilitiesReady && capabilities?.canCreate);

  const statusHistoryQuery = useQuery({
    queryKey: ["company", companyId, "org-structure-status-history", version.id],
    queryFn: async () =>
      (
        await api.get<{
          success: true;
          data: { items: OrgStructureVersionStatusHistoryItem[] };
        }>(
          `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(version.id)}/status-history`,
        )
      ).data.data.items,
  });

  const operationalHistoryQuery = useQuery({
    queryKey: ["company", companyId, "org-structure-operational-history"],
    queryFn: async () =>
      (
        await api.get<{
          success: true;
          data: { items: OrgStructureOperationalActivationItem[] };
        }>(
          `/companies/${encodeURIComponent(companyId)}/org-structure/operational-activation-history`,
        )
      ).data.data.items,
  });

  const operationalForVersion = useMemo(
    () =>
      (operationalHistoryQuery.data ?? []).filter(
        (row) => row.activatedVersionId === version.id,
      ),
    [operationalHistoryQuery.data, version.id],
  );

  const timelineEvents = useMemo(
    () =>
      buildOrgStructureVersionTimeline({
        version,
        statusHistory: statusHistoryQuery.data ?? [],
        operationalForVersion,
        baseVersionNumber,
      }),
    [
      version,
      statusHistoryQuery.data,
      operationalForVersion,
      baseVersionNumber,
    ],
  );

  const invalidateHistory = async () => {
    await queryClient.invalidateQueries({
      queryKey: ["company", companyId, "org-structure-status-history", version.id],
    });
    await queryClient.invalidateQueries({
      queryKey: ["company", companyId, "org-structure-operational-history"],
    });
  };

  const preflightQuery = useQuery({
    queryKey: ["company", companyId, "org-structure-publish-preflight", version.id],
    enabled: version.status === "APPROVED",
    queryFn: async () =>
      (
        await api.get<{ success: true; data: OrgStructurePublishPreflight }>(
          `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(version.id)}/publish-preflight`,
        )
      ).data.data,
  });

  const approveMutation = useMutation({
    mutationFn: async () =>
      (
        await api.post<{ success: true; data: OrgStructureVersionMeta }>(
          `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(version.id)}/approve`,
          {
            effectiveFrom,
            resolutionReference: resolutionReference.trim() || null,
            approvalNote: approvalNote.trim() || null,
          },
        )
      ).data.data,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["company", companyId, "org-structure-versions"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["company", companyId, "org-structure-publish-preflight", version.id],
      });
      setPublishConfirm(false);
      await invalidateHistory();
    },
  });

  const activatePreflightQuery = useQuery({
    queryKey: ["company", companyId, "org-structure-activate-preflight", version.id],
    enabled: isActivatable,
    queryFn: async () =>
      (
        await api.get<{
          success: true;
          data: OrgStructurePublishPreflight & { structuralEffectiveFrom: string };
        }>(
          `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(version.id)}/activate-preflight`,
        )
      ).data.data,
  });

  const publishMutation = useMutation({
    mutationFn: async () =>
      (
        await api.post<{ success: true; data: OrgStructureVersionPublishResult }>(
          `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(version.id)}/publish`,
          {},
        )
      ).data.data,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["company", companyId] });
      await queryClient.invalidateQueries({
        queryKey: ["company", companyId, "org-structure-versions"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["company", companyId, "org-structure-publish-preflight", version.id],
      });
      setPublishConfirm(false);
      await invalidateHistory();
    },
  });

  const activateMutation = useMutation({
    mutationFn: async () =>
      (
        await api.post<{ success: true; data: OrgStructureVersionActivateResult }>(
          `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(version.id)}/activate`,
          {},
        )
      ).data.data,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["company", companyId] });
      await queryClient.invalidateQueries({
        queryKey: ["company", companyId, "org-structure-versions"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["company", companyId, "org-structure-activate-preflight", version.id],
      });
      await invalidateHistory();
    },
  });

  const reapplyMutation = useMutation({
    mutationFn: async () =>
      (
        await api.post<{ success: true; data: OrgStructureVersionActivateResult }>(
          `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(version.id)}/activate/reapply`,
          {},
        )
      ).data.data,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["company", companyId] });
      await queryClient.invalidateQueries({
        queryKey: ["company", companyId, "org-structure-versions"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["company", companyId, "org-structure-activate-preflight", version.id],
      });
      await invalidateHistory();
    },
  });

  const locked = version.status === "ARCHIVED";

  const publishPreflightBlocking = preflightQuery.data?.hasBlockingConflicts === true;
  const publishCheckboxDisabled = isPreflightCheckboxDisabled({
    preflightLoading: preflightQuery.isLoading,
    preflightError: preflightQuery.isError,
    preflightSuccess: preflightQuery.isSuccess,
    hasBlockingConflicts: publishPreflightBlocking,
  });

  const activatePreflightBlocking = activatePreflightQuery.data?.hasBlockingConflicts === true;
  const activateCheckboxDisabled = isPreflightCheckboxDisabled({
    preflightLoading: activatePreflightQuery.isLoading,
    preflightError: activatePreflightQuery.isError,
    preflightSuccess: activatePreflightQuery.isSuccess,
    hasBlockingConflicts: activatePreflightBlocking,
  });

  const publishReady = canEnablePublishAction({
    versionStatus: version.status,
    preflightLoading: preflightQuery.isLoading,
    preflightSuccess: preflightQuery.isSuccess,
    preflightError: preflightQuery.isError,
    hasBlockingConflicts: publishPreflightBlocking,
    publishConfirm,
    publishPending: publishMutation.isPending,
  });

  const activateReady = canEnableActivateAction({
    preflightLoading: activatePreflightQuery.isLoading,
    preflightSuccess: activatePreflightQuery.isSuccess,
    preflightError: activatePreflightQuery.isError,
    hasBlockingConflicts: activatePreflightBlocking,
    activateConfirm,
    activatePending: activateMutation.isPending,
  });

  const reapplyReady =
    reapplyConfirm &&
    !reapplyMutation.isPending &&
    activatePreflightQuery.isSuccess &&
    !activatePreflightQuery.isError &&
    !activatePreflightQuery.isLoading &&
    !activatePreflightBlocking;

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="text-base font-bold text-text-primary">جریان تصویب و انتشار</h3>
        <button type="button" className="text-sm font-semibold text-primary" onClick={onBack}>
          ← بازگشت به فهرست
        </button>
      </div>

      <VersionMetaSummary
        version={version}
        baseVersionLabel={baseVersionLabel}
        onViewSnapshot={onViewSnapshot}
        onOpenDraft={onOpenDraft}
      />

      <VersionDraftMetaLifecycleSection
        companyId={companyId}
        version={version}
        canManage={canManageDraft}
        onDeleted={onVersionDeleted}
      />

      {workflowCapabilitiesError ? (
        <p className="rounded-xl border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger">
          {workflowCapabilitiesError}
        </p>
      ) : workflowCapabilitiesLoading && !workflowCapabilitiesReady ? (
        <p className="text-sm text-text-secondary">در حال بارگذاری مجوزهای گردش کار…</p>
      ) : null}

      <div className="space-y-3 rounded-xl border border-border bg-background/30 p-3">
        <h4 className="text-sm font-bold text-text-primary">خط زمانی نسخه</h4>
        <VersionHistoryTimeline
          events={timelineEvents}
          loading={statusHistoryQuery.isLoading}
          errorMessage={
            statusHistoryQuery.isError
              ? getApiErrorMessage(statusHistoryQuery.error, "بارگذاری تاریخچه ناموفق بود.")
              : null
          }
        />
      </div>

      <div className="space-y-2 rounded-xl border border-border bg-background/30 p-3">
        <h4 className="text-sm font-bold text-text-primary">جزئیات عملیاتی‌سازی</h4>
        <p className="text-xs text-text-secondary">
          رویدادهای اعمال Snapshot روی ساختار عملیاتی برای همین نسخه.
        </p>
        <VersionOperationalActivationsSection
          items={operationalForVersion}
          loading={operationalHistoryQuery.isLoading}
          errorMessage={
            operationalHistoryQuery.isError
              ? getApiErrorMessage(
                  operationalHistoryQuery.error,
                  "بارگذاری تاریخ عملیاتی‌سازی ناموفق بود.",
                )
              : null
          }
        />
      </div>

      {version.status === "PROPOSED" && canApprove ? (
        <div className="space-y-3 rounded-xl border border-primary/25 bg-primary/5 p-3">
          <h4 className="text-sm font-bold text-text-primary">تصویب نسخه</h4>
          <p className="text-xs text-text-secondary">
            تاریخ مصوبه (decree) تاریخ رسمی نسخه است و می‌تواند در گذشته باشد. تغییر
            ساختار عملیاتی فقط پس از انتشار و{" "}
            <strong>عملیاتی‌سازی موفق</strong> با تاریخ همان روز اعمال می‌شود — انتشار
            ساختار Live را تغییر نمی‌دهد.
          </p>
          <label className="block text-sm font-medium">
            تاریخ مصوبه *
            <input
              type="date"
              max={decreeTodayMax}
              className="mt-1 w-full max-w-xs rounded-xl border border-border bg-background px-3 py-2 text-sm"
              value={effectiveFrom}
              onChange={(e) => setEffectiveFrom(e.target.value)}
            />
          </label>
          {approveDateInFuture ? (
            <p className="text-sm text-danger">
              تاریخ مصوبه نمی‌تواند بعد از امروز ({toFarsiNumber(decreeTodayMax)}) باشد.
            </p>
          ) : null}
          <label className="block text-sm font-medium">
            مرجع مصوبه
            <input
              className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
              value={resolutionReference}
              onChange={(e) => setResolutionReference(e.target.value)}
            />
          </label>
          <label className="block text-sm font-medium">
            یادداشت تصویب
            <textarea
              className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
              rows={2}
              value={approvalNote}
              onChange={(e) => setApprovalNote(e.target.value)}
            />
          </label>
          {approveMutation.isError ? (
            <p className="text-sm text-danger">
              {getApiErrorMessage(approveMutation.error, "تصویب ناموفق بود.")}
            </p>
          ) : null}
          {approveMutation.isSuccess ? (
            <p className="text-sm text-success">نسخه تصویب شد. اکنون می‌توانید انتشار دهید.</p>
          ) : null}
          <Button
            type="button"
            variant="primary"
            disabled={approveMutation.isPending || !effectiveFrom || approveDateInFuture}
            onClick={() => approveMutation.mutate()}
          >
            {approveMutation.isPending ? "در حال تصویب…" : "تصویب نسخه"}
          </Button>
        </div>
      ) : null}

      {version.status === "PROPOSED" && workflowCapabilitiesReady && !canApprove ? (
        <p className="rounded-lg border border-border bg-background/60 px-3 py-2 text-sm text-text-secondary">
          برای تصویب این نسخه به مجوز تصویب نسخه ساختار نیاز دارید؛ تاریخچه را می‌توانید
          مشاهده کنید.
        </p>
      ) : null}

      {version.status === "APPROVED" ? (
        <div className="space-y-3">
          <h4 className="text-sm font-bold text-text-primary">انتشار رسمی</h4>
          <p className="text-xs text-text-secondary">
            پس از انتشار، Snapshot قفل می‌شود. اعمال روی ساختار عملیاتی جداگانه و با اقدام مدیر
            انجام می‌شود.
          </p>
          <PublishPreflightDisplay
            preflight={preflightQuery.data ?? null}
            loading={preflightQuery.isLoading}
            phase="PUBLISH"
          />
          {preflightQuery.isError ? (
            <p className="text-sm text-danger">
              {getApiErrorMessage(preflightQuery.error, "پیش‌پرواز ناموفق بود.")}
            </p>
          ) : null}
          <label className="flex items-start gap-2 text-sm text-text-secondary">
            <input
              type="checkbox"
              className="mt-1"
              checked={publishConfirm}
              onChange={(e) => setPublishConfirm(e.target.checked)}
              disabled={publishCheckboxDisabled}
            />
            <span>تأیید می‌کنم این نسخه رسماً منتشر شود (بدون تغییر ساختار عملیاتی).</span>
          </label>
          {publishMutation.isError ? (
            <p className="text-sm text-danger">
              {getApiErrorMessage(publishMutation.error, "انتشار ناموفق بود.")}
            </p>
          ) : null}
          {publishMutation.isSuccess ? (
            <p className="text-sm text-success">
              نسخه منتشر شد. در صورت نیاز، از بخش عملیاتی‌سازی استفاده کنید.
            </p>
          ) : null}
          {canPublish ? (
            <Button
              type="button"
              variant="primary"
              disabled={!publishReady}
              onClick={() => publishMutation.mutate()}
            >
              {publishMutation.isPending ? "در حال انتشار…" : "انتشار نسخه"}
            </Button>
          ) : workflowCapabilitiesReady ? (
            <p className="text-sm text-text-secondary">
              برای انتشار رسمی به مجوز انتشار نسخه ساختار نیاز دارید.
            </p>
          ) : null}
        </div>
      ) : null}

      {isActivatable ? (
        <div className="space-y-3 rounded-xl border border-primary/25 bg-primary/5 p-3">
          <h4 className="text-sm font-bold text-text-primary">عملیاتی‌سازی ساختار</h4>
          <p className="text-xs text-text-secondary">
            اعمال Snapshot روی ساختار عملیاتی با تاریخ{" "}
            <strong>روز موفقیت این عملیات</strong> انجام می‌شود. تاریخ مصوبه (
            {version.validFrom ? formatPersianDate(version.validFrom) : "—"}) فقط شناسنامه
            رسمی نسخه است و بازهٔ گذشتهٔ آن باعث اعمال بازگشتی روی Live نمی‌شود.
          </p>
          <PublishPreflightDisplay
            preflight={activatePreflightQuery.data ?? null}
            loading={activatePreflightQuery.isLoading}
            phase="ACTIVATE"
          />
          {activatePreflightQuery.isError ? (
            <p className="text-sm text-danger">
              {getApiErrorMessage(
                activatePreflightQuery.error,
                "پیش‌پرواز عملیاتی‌سازی ناموفق بود.",
              )}
            </p>
          ) : null}
          {!version.isOperationalForCompany ? (
            <>
              <label className="flex items-start gap-2 text-sm text-text-secondary">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={activateConfirm}
                  onChange={(e) => setActivateConfirm(e.target.checked)}
                  disabled={activateCheckboxDisabled}
                />
                <span>تأیید می‌کنم این نسخه به‌عنوان ساختار عملیاتی شرکت اعمال شود.</span>
              </label>
              {activateMutation.isError ? (
                <p className="text-sm text-danger">
                  {formatOrgStructureActivationError(
                    activateMutation.error,
                    "عملیاتی‌سازی ناموفق بود.",
                  )}
                </p>
              ) : null}
              {activateMutation.isSuccess && !activateMutation.data?.skipped ? (
                <p className="text-sm text-success">ساختار عملیاتی با موفقیت به‌روزرسانی شد.</p>
              ) : null}
              {activateMutation.isSuccess && activateMutation.data?.skipped ? (
                <p className="text-sm text-warning">{activateMutation.data.message}</p>
              ) : null}
              {canActivate ? (
                <Button
                  type="button"
                  variant="primary"
                  disabled={!activateReady}
                  onClick={() => activateMutation.mutate()}
                >
                  {activateMutation.isPending ? "در حال اعمال…" : "عملیاتی کردن این نسخه"}
                </Button>
              ) : workflowCapabilitiesReady ? (
                <p className="text-sm text-text-secondary">
                  برای عملیاتی‌سازی به مجوز انتشار/عملیاتی‌سازی نسخه نیاز دارید.
                </p>
              ) : null}
            </>
          ) : (
            <>
              <p className="text-sm text-success">این نسخه اکنون ساختار عملیاتی شرکت است.</p>
              {canActivate ? (
                <>
                  <label className="flex items-start gap-2 text-sm text-text-secondary">
                    <input
                      type="checkbox"
                      className="mt-1"
                      checked={reapplyConfirm}
                      onChange={(e) => setReapplyConfirm(e.target.checked)}
                      disabled={activateCheckboxDisabled}
                    />
                    <span>
                      می‌خواهم Snapshot همین نسخه را دوباره روی ساختار عملیاتی بازاعمال کنم
                      (تاریخ ساختاری جدید از امروز).
                    </span>
                  </label>
                  {reapplyMutation.isError ? (
                    <p className="text-sm text-danger">
                      {formatOrgStructureActivationError(
                        reapplyMutation.error,
                        "بازاعمال ناموفق بود.",
                      )}
                    </p>
                  ) : null}
                  {reapplyMutation.isSuccess ? (
                    <p className="text-sm text-success">بازاعمال Snapshot انجام شد.</p>
                  ) : null}
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={!reapplyReady}
                    onClick={() => reapplyMutation.mutate()}
                  >
                    {reapplyMutation.isPending ? "در حال بازاعمال…" : "بازاعمال Snapshot عملیاتی"}
                  </Button>
                </>
              ) : null}
            </>
          )}
        </div>
      ) : null}

      {locked ? (
        <p className="rounded-lg border border-border bg-background/60 px-3 py-2 text-sm text-text-secondary">
          این نسخه بایگانی شده و قابل تغییر نیست.
        </p>
      ) : null}

      {version.status === "PUBLISHED" || version.status === "SUPERSEDED" ? (
        <p className="rounded-lg border border-border bg-background/60 px-3 py-2 text-sm text-text-secondary">
          Snapshot این نسخه فقط‌خواندنی است.
        </p>
      ) : null}
    </section>
  );
}

function VersionMetaSummary({
  version: v,
  baseVersionLabel,
  onViewSnapshot,
  onOpenDraft,
}: {
  version: OrgStructureVersionMeta;
  baseVersionLabel: string | null;
  onViewSnapshot: () => void;
  onOpenDraft?: () => void;
}) {
  const operationalBadge = versionOperationalBadgeLabel(v);
  return (
    <div className="grid gap-2 rounded-xl border border-border bg-background/40 p-3 text-sm sm:grid-cols-2">
      <div>
        <span className="text-text-secondary">شماره: </span>
        <span className="font-bold">{toFarsiNumber(String(v.versionNumber))}</span>
        <span
          className={`mr-2 inline-flex text-xs font-semibold ${versionStatusClass(v.status)}`}
        >
          {orgStructureVersionStatusLabel[v.status] ?? v.status}
        </span>
        {operationalBadge ? (
          <span className="mr-2 inline-flex rounded-full bg-background px-2 py-0.5 text-xs font-semibold text-text-secondary">
            {operationalBadge}
          </span>
        ) : null}
      </div>
      <div>
        <span className="text-text-secondary">منبع: </span>
        {orgStructureVersionSourceLabel[v.source] ?? v.source}
      </div>
      <div className="sm:col-span-2 font-medium">{v.title}</div>
      {v.description ? (
        <p className="sm:col-span-2 text-text-secondary">{v.description}</p>
      ) : null}
      <MetaFields v={v} baseVersionLabel={baseVersionLabel} />
      <div className="flex flex-col gap-1 sm:col-span-2">
        {v.status === "PROPOSED" && onOpenDraft ? (
          <button
            type="button"
            className="text-right text-sm font-semibold text-primary"
            onClick={onOpenDraft}
          >
            طراحی / ویرایش پیش‌نویس
          </button>
        ) : null}
        <button
          type="button"
          className="text-right text-sm font-semibold text-primary"
          onClick={onViewSnapshot}
        >
          مشاهده Snapshot (فقط‌خواندنی)
        </button>
      </div>
    </div>
  );
}

function MetaFields({
  v,
  baseVersionLabel,
}: {
  v: OrgStructureVersionMeta;
  baseVersionLabel: string | null;
}) {
  return (
  <div className="sm:col-span-2 space-y-3">
      <div className="grid gap-2 sm:grid-cols-2">
        <div>
          <span className="text-text-secondary">ایجاد: </span>
          {formatPersianDate(v.createdAt.slice(0, 10))}
          {v.createdByName ? ` — ${v.createdByName}` : ""}
        </div>
        <div>
          <span className="text-text-secondary">Snapshot تاریخ: </span>
          {formatPersianDate(v.captureAsOfDate)}
        </div>
      </div>
      <div className="block rounded-lg border border-border/70 bg-background/60 p-2">
        <p className="text-xs font-bold text-text-primary">تاریخ‌ها</p>
        <div className="mt-2 grid gap-2 text-sm sm:grid-cols-3">
          <div>
            <p className="text-[11px] text-text-secondary">تاریخ تصویب</p>
            <p>
              {v.approvedAt ? formatPersianDate(v.approvedAt) : "—"}
              {v.approvedByName ? (
                <span className="block text-xs text-text-secondary">{v.approvedByName}</span>
              ) : null}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-text-secondary">تاریخ مصوبه</p>
            <p>
              {v.validFrom ? formatPersianDate(v.validFrom) : "—"}
              {v.validTo ? (
                <span className="block text-xs text-text-secondary">
                  تا {formatPersianDate(v.validTo)}
                </span>
              ) : null}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-text-secondary">تاریخ اجرای واقعی (عملیاتی)</p>
            <p>{v.operationalAppliedAt ? formatPersianDate(v.operationalAppliedAt) : "—"}</p>
          </div>
        </div>
        {v.publishedAt ? (
          <p className="mt-2 text-xs text-text-secondary">
            تاریخ انتشار رسمی: {formatPersianDate(v.publishedAt)}
          </p>
        ) : null}
      </div>
      <div>
        <span className="text-text-secondary">مصوبه: </span>
        {v.resolutionReference ?? "—"}
      </div>
      {baseVersionLabel ? (
        <div>
          <span className="text-text-secondary">نسخه مبنا (بازیابی): </span>
          {baseVersionLabel}
        </div>
      ) : null}
    </div>
  );
}