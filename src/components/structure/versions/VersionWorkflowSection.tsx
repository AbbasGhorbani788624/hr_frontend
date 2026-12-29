import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { api, getApiErrorMessage } from "../../../lib/api";
import {
  buildOrgStructureVersionTimeline,
  type OrgStructureOperationalActivationItem,
  type OrgStructureVersionStatusHistoryItem,
} from "../../../lib/buildOrgStructureVersionTimeline";
import type {
  OrgStructurePublishPreflight,
  OrgStructureVersionActivateResult,
  OrgStructureVersionContent,
  OrgStructureVersionMeta,
  OrgStructureVersionPublishResult,
  OrgStructureVersionWorkflowCapabilities,
} from "../../../lib/orgStructureVersionTypes";
import { VersionHistoryTimeline } from "./VersionHistoryTimeline";
import { VersionOperationalActivationsSection } from "./VersionOperationalActivationsSection";
import { VersionWorkflowStepper } from "./VersionWorkflowStepper";
import {
  orgStructureVersionSourceLabel,
  orgStructureVersionStatusLabel,
  versionOperationalBadgeLabel,
  versionStatusClass,
  isOrgStructureEffectiveFromFuture,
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
import {
  canEnableApproveAndPublishAction,
  primaryWorkflowActionLabel,
  resolvePrimaryWorkflowAction,
  workflowNextStepHint,
  type PrimaryWorkflowAction,
} from "../../../lib/versionWorkflowUx";
import { calendarTodayIso } from "../../../utils/calendarToday";
import { VersionDraftMetaLifecycleSection } from "./draft/VersionDraftMetaLifecycleSection";
import { VersionWorkflowOperationalDiff } from "./VersionWorkflowOperationalDiff";

type ApprovePublishOutcome =
  | { kind: "published" }
  | { kind: "approved-only"; reason: "preflight-block" | "publish-error"; detail: string };

export function VersionWorkflowSection({
  companyId,
  version,
  operationalVersionId,
  operationalVersion,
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
  operationalVersionId: string | null;
  operationalVersion: OrgStructureVersionMeta | null;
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
  const [approveOnlyConfirm, setApproveOnlyConfirm] = useState(false);
  const [activateConfirm, setActivateConfirm] = useState(false);
  const [reapplyConfirm, setReapplyConfirm] = useState(false);
  const [actionPanelOpen, setActionPanelOpen] = useState(false);
  const [approvePublishPartial, setApprovePublishPartial] = useState<string | null>(
    null,
  );
  const [showReapply, setShowReapply] = useState(false);

  const isActivatable =
    version.status === "PUBLISHED" || version.status === "SUPERSEDED";

  const canApprove = Boolean(workflowCapabilitiesReady && capabilities?.canApprove);
  const canPublish = Boolean(workflowCapabilitiesReady && capabilities?.canPublish);
  const canActivate = Boolean(workflowCapabilitiesReady && capabilities?.canActivate);
  const canManageDraft = Boolean(workflowCapabilitiesReady && capabilities?.canCreate);

  const primaryAction: PrimaryWorkflowAction = workflowCapabilitiesReady
    ? resolvePrimaryWorkflowAction(version, {
        canApprove,
        canPublish,
        canActivate,
      })
    : null;
  const primaryLabel = primaryWorkflowActionLabel(primaryAction);
  const nextHint = workflowNextStepHint(version);

  useEffect(() => {
    if (approvePublishPartial) {
      setActionPanelOpen(true);
    }
  }, [approvePublishPartial]);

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
    [version, statusHistoryQuery.data, operationalForVersion, baseVersionNumber],
  );

  const invalidateAll = async () => {
    await queryClient.invalidateQueries({ queryKey: ["company", companyId] });
    await queryClient.invalidateQueries({
      queryKey: ["company", companyId, "org-structure-versions"],
    });
    await invalidateHistory();
  };

  const invalidateHistory = async () => {
    await queryClient.invalidateQueries({
      queryKey: ["company", companyId, "org-structure-status-history", version.id],
    });
    await queryClient.invalidateQueries({
      queryKey: ["company", companyId, "org-structure-operational-history"],
    });
  };

  const contentSummaryQuery = useQuery({
    queryKey: ["company", companyId, "org-structure-version-content", version.id],
    enabled:
      actionPanelOpen &&
      (version.status === "PROPOSED" ||
        version.status === "APPROVED" ||
        primaryAction === "approve-and-publish"),
    queryFn: async () =>
      (
        await api.get<{ success: true; data: OrgStructureVersionContent }>(
          `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(version.id)}/content`,
        )
      ).data.data,
  });

  const preflightQuery = useQuery({
    queryKey: ["company", companyId, "org-structure-publish-preflight", version.id],
    enabled: version.status === "APPROVED" && (actionPanelOpen || Boolean(approvePublishPartial)),
    queryFn: async () =>
      (
        await api.get<{ success: true; data: OrgStructurePublishPreflight }>(
          `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(version.id)}/publish-preflight`,
        )
      ).data.data,
  });

  const activatePreflightQuery = useQuery({
    queryKey: ["company", companyId, "org-structure-activate-preflight", version.id],
    enabled:
      isActivatable &&
      ((!version.isOperationalForCompany && actionPanelOpen) || version.isOperationalForCompany),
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

  const approvePayload = () => ({
    effectiveFrom,
    resolutionReference: resolutionReference.trim() || null,
    approvalNote: approvalNote.trim() || null,
  });

  const approveAndPublishMutation = useMutation({
    mutationFn: async (): Promise<ApprovePublishOutcome> => {
      await api.post<{ success: true; data: OrgStructureVersionMeta }>(
        `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(version.id)}/approve`,
        approvePayload(),
      );
      const preflight = (
        await api.get<{ success: true; data: OrgStructurePublishPreflight }>(
          `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(version.id)}/publish-preflight`,
        )
      ).data.data;
      if (preflight.hasBlockingConflicts) {
        return {
          kind: "approved-only",
          reason: "preflight-block",
          detail:
            "نسخه با موفقیت تأیید شد، اما پیش از انتشار، تعارض‌های مسدودکننده باید رفع شوند.",
        };
      }
      try {
        await api.post<{ success: true; data: OrgStructureVersionPublishResult }>(
          `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(version.id)}/publish`,
          {},
        );
        return { kind: "published" };
      } catch (publishErr) {
        return {
          kind: "approved-only",
          reason: "publish-error",
          detail: getApiErrorMessage(publishErr, "انتشار ناموفق بود."),
        };
      }
    },
    onSuccess: async (outcome) => {
      await invalidateAll();
      setPublishConfirm(false);
      if (outcome.kind === "published") {
        setApprovePublishPartial(null);
        setActionPanelOpen(false);
      } else {
        setApprovePublishPartial(outcome.detail);
        setActionPanelOpen(true);
        await queryClient.invalidateQueries({
          queryKey: ["company", companyId, "org-structure-publish-preflight", version.id],
        });
      }
    },
    onError: () => {
      setApprovePublishPartial(null);
    },
  });

  const approveOnlyMutation = useMutation({
    mutationFn: async () =>
      (
        await api.post<{ success: true; data: OrgStructureVersionMeta }>(
          `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(version.id)}/approve`,
          approvePayload(),
        )
      ).data.data,
    onSuccess: async () => {
      await invalidateAll();
      setActionPanelOpen(false);
    },
    onError: () => {},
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
      await invalidateAll();
      setPublishConfirm(false);
      setActionPanelOpen(false);
      setApprovePublishPartial(null);
    },
    onError: () => {},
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
      await invalidateAll();
      setActivateConfirm(false);
      setActionPanelOpen(false);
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
      await invalidateAll();
      setReapplyConfirm(false);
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

  const approvePublishReady = canEnableApproveAndPublishAction({
    effectiveFrom,
    approveDateInFuture,
    finalConfirm: publishConfirm,
    pending: approveAndPublishMutation.isPending,
  });

  const approveOnlyReady =
    !approveOnlyMutation.isPending &&
    Boolean(effectiveFrom) &&
    !approveDateInFuture &&
    approveOnlyConfirm;

  const workflowBusy =
    approveAndPublishMutation.isPending ||
    approveOnlyMutation.isPending ||
    publishMutation.isPending ||
    activateMutation.isPending;

  const showPublishPanel =
    version.status === "APPROVED" ||
    (approvePublishPartial != null && version.status !== "PROPOSED");

  const panelMode: PrimaryWorkflowAction =
    approvePublishPartial && version.status === "APPROVED"
      ? "publish-only"
      : primaryAction === "approve-and-publish" && version.status === "PROPOSED"
        ? "approve-and-publish"
        : primaryAction === "approve-only" && version.status === "PROPOSED"
          ? "approve-only"
          : primaryAction;

  const showOperationalDiff =
    actionPanelOpen &&
    (panelMode === "approve-and-publish" ||
      panelMode === "approve-only" ||
      panelMode === "publish-only" ||
      panelMode === "activate" ||
      Boolean(approvePublishPartial));

  const publishContinuationVisible =
    Boolean(approvePublishPartial) && version.status === "APPROVED" && canPublish;

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="text-base font-bold text-text-primary">گردش کار نسخه</h3>
        <button type="button" className="text-sm font-semibold text-primary" onClick={onBack}>
          ← بازگشت به فهرست
        </button>
      </div>

      <div className="space-y-3 rounded-xl border border-border bg-background/40 p-3">
        <VersionWorkflowStepper version={version} />
        <p className="text-sm text-text-secondary">{nextHint}</p>
      </div>

      {version.isOperationalForCompany ? (
        <div
          className="rounded-xl border border-success/35 bg-success/10 px-3 py-2 text-sm text-success"
          role="status"
        >
          <p className="font-bold">ساختار عملیاتی فعلی شرکت</p>
          <p className="mt-1 text-xs text-text-primary">
            وضعیت انتشار: {orgStructureVersionStatusLabel[version.status] ?? version.status}
            {version.status === "SUPERSEDED"
              ? " (نسخه رسمی جدیدتری منتشر شده؛ این نسخه هنوز روی Live نشسته است تا عملیاتی‌سازی نسخهٔ دیگر)"
              : null}
          </p>
        </div>
      ) : null}

      {publishContinuationVisible ? (
        <div
          className="rounded-xl border border-warning/40 bg-warning/5 px-3 py-3 text-sm"
          role="status"
        >
          <p className="font-bold text-text-primary">تأیید انجام شد — انتشار ناتمام مانده</p>
          <p className="mt-1 text-text-secondary">{approvePublishPartial}</p>
          <p className="mt-2 text-xs text-text-secondary">
            نسخه اکنون در وضعیت «تأییدشده» است. پنل انتشار باز است؛ پس از رفع موارد، انتشار را
            تکمیل کنید.
          </p>
          {!actionPanelOpen ? (
            <Button
              type="button"
              variant="primary"
              className="mt-3"
              onClick={() => setActionPanelOpen(true)}
            >
              ادامه انتشار نسخه
            </Button>
          ) : null}
        </div>
      ) : null}

      {primaryLabel && !locked ? (
        <div className="flex flex-wrap items-center gap-2">
          {!actionPanelOpen ? (
            <Button
              type="button"
              variant="primary"
              disabled={!workflowCapabilitiesReady || workflowCapabilitiesLoading}
              onClick={() => {
                setActionPanelOpen(true);
                if (version.status === "PROPOSED" && !approvePublishPartial) {
                  setApprovePublishPartial(null);
                }
              }}
            >
              {primaryLabel}
            </Button>
          ) : (
            <Button
              type="button"
              variant="secondary"
              disabled={workflowBusy}
              onClick={() => setActionPanelOpen(false)}
            >
              بستن پنل اقدام
            </Button>
          )}
        </div>
      ) : null}

      {actionPanelOpen && panelMode && !locked ? (
        <div className="space-y-3 rounded-xl border border-primary/25 bg-primary/5 p-3">
          <h4 className="text-sm font-bold text-text-primary">
            {primaryWorkflowActionLabel(panelMode)}
          </h4>

          <SnapshotSummaryStrip
            loading={contentSummaryQuery.isLoading}
            content={contentSummaryQuery.data}
            onViewSnapshot={onViewSnapshot}
          />

          <VersionWorkflowOperationalDiff
            companyId={companyId}
            draftVersionId={version.id}
            draftVersionNumber={version.versionNumber}
            draftTitle={version.title}
            operationalVersionId={operationalVersionId}
            operationalVersionNumber={operationalVersion?.versionNumber ?? null}
            operationalTitle={operationalVersion?.title ?? null}
            enabled={showOperationalDiff}
          />

          {panelMode === "approve-only" && canApprove && !canPublish ? (
            <p className="rounded-lg border border-border bg-background/60 px-3 py-2 text-xs text-text-secondary">
              فقط مجوز <strong className="text-text-primary">تأیید</strong> را دارید. پس از تأیید،
              کاربر با مجوز <strong className="text-text-primary">انتشار</strong> باید نسخه را منتشر
              کند — انتشار از اینجا در دسترس شما نیست.
            </p>
          ) : null}

          {panelMode === "approve-and-publish" || panelMode === "approve-only" ? (
            <ApproveFieldsBlock
              decreeTodayMax={decreeTodayMax}
              effectiveFrom={effectiveFrom}
              setEffectiveFrom={setEffectiveFrom}
              approveDateInFuture={approveDateInFuture}
              resolutionReference={resolutionReference}
              setResolutionReference={setResolutionReference}
              approvalNote={approvalNote}
              setApprovalNote={setApprovalNote}
            />
          ) : null}

          {version.status === "APPROVED" ? (
            <ApprovalInfoReadonly version={version} />
          ) : null}

          {panelMode === "approve-only" ? (
            <label className="flex items-start gap-2 text-sm text-text-secondary">
              <input
                type="checkbox"
                className="mt-1"
                checked={approveOnlyConfirm}
                onChange={(e) => setApproveOnlyConfirm(e.target.checked)}
              />
              <span>تأیید نهایی: ثبت مصوبه و تأیید این نسخه را می‌خواهم (بدون انتشار).</span>
            </label>
          ) : null}

          {(showPublishPanel && panelMode !== "activate") ||
          panelMode === "approve-and-publish" ? (
            <p className="text-xs text-text-secondary">
              انتشار Snapshot رسمی را قفل می‌کند و ساختار عملیاتی (Live) را تغییر{" "}
              <strong className="font-semibold text-text-primary">نمی‌دهد</strong>.
            </p>
          ) : null}

          {(version.status === "APPROVED" && actionPanelOpen) ||
          approvePublishPartial != null ? (
            <>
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
                  disabled={panelMode === "approve-and-publish" ? false : publishCheckboxDisabled}
                />
                <span>
                  {panelMode === "approve-and-publish"
                    ? "تأیید نهایی: ثبت مصوبه و انتشار رسمی این نسخه را می‌خواهم (هر دو مرحله پشت‌سرهم)."
                    : "تأیید می‌کنم این نسخه رسماً منتشر شود (بدون تغییر ساختار عملیاتی)."}
                </span>
              </label>
            </>
          ) : null}

          {approvePublishPartial && actionPanelOpen ? (
            <p className="rounded-lg border border-warning/40 bg-warning/5 px-3 py-2 text-sm text-warning">
              مرحله تأیید موفق بود. انتشار تکمیل نشد — جزئیات در بالا آمده است. پس از رفع موارد،
              «اجرای انتشار» را بزنید.
            </p>
          ) : null}

          {panelMode === "activate" ? (
            <>
              <p className="rounded-lg border border-warning/35 bg-warning/5 px-3 py-2 text-sm text-text-primary">
                با عملیاتی‌سازی این نسخه، ساختار فعلی شرکت با ساختار این نسخه جایگزین می‌شود. این
                تغییر بر ساختار عملیاتی شرکت تأثیر می‌گذارد.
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
              <label className="flex items-start gap-2 text-sm text-text-secondary">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={activateConfirm}
                  onChange={(e) => setActivateConfirm(e.target.checked)}
                  disabled={activateCheckboxDisabled}
                />
                <span>تأیید نهایی: این نسخه را به‌عنوان ساختار عملیاتی شرکت اعمال می‌کنم.</span>
              </label>
            </>
          ) : null}

          <WorkflowPanelErrors
            approveAndPublish={approveAndPublishMutation}
            approveOnly={approveOnlyMutation}
            publish={publishMutation}
            activate={activateMutation}
          />

          <div className="flex flex-wrap gap-2">
            {panelMode === "approve-and-publish" && canApprove && canPublish ? (
              <Button
                type="button"
                variant="primary"
                disabled={!approvePublishReady}
                onClick={() => approveAndPublishMutation.mutate()}
              >
                {approveAndPublishMutation.isPending
                  ? "در حال تأیید و انتشار…"
                  : "اجرای تأیید و انتشار"}
              </Button>
            ) : null}
            {panelMode === "approve-only" && canApprove ? (
              <Button
                type="button"
                variant="primary"
                disabled={!approveOnlyReady}
                onClick={() => approveOnlyMutation.mutate()}
              >
                {approveOnlyMutation.isPending ? "در حال تأیید…" : "اجرای تأیید نسخه"}
              </Button>
            ) : null}
            {(panelMode === "publish-only" || showPublishPanel) &&
            version.status === "APPROVED" &&
            canPublish ? (
              <Button
                type="button"
                variant="primary"
                disabled={!publishReady}
                onClick={() => publishMutation.mutate()}
              >
                {publishMutation.isPending ? "در حال انتشار…" : "اجرای انتشار"}
              </Button>
            ) : null}
            {panelMode === "activate" && canActivate ? (
              <Button
                type="button"
                variant="primary"
                disabled={!activateReady}
                onClick={() => activateMutation.mutate()}
              >
                {activateMutation.isPending ? "در حال عملیاتی‌سازی…" : "اجرای عملیاتی‌سازی"}
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      {workflowCapabilitiesError ? (
        <p className="rounded-xl border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger">
          {workflowCapabilitiesError}
        </p>
      ) : workflowCapabilitiesLoading && !workflowCapabilitiesReady ? (
        <p className="text-sm text-text-secondary">در حال بارگذاری مجوزهای گردش کار…</p>
      ) : null}

      {workflowCapabilitiesReady && !version.isOperationalForCompany && !locked ? (
        <PermissionHint
          version={version}
          canApprove={canApprove}
          canPublish={canPublish}
          canActivate={canActivate}
          hasPrimaryAction={Boolean(primaryLabel)}
        />
      ) : null}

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

      {version.isOperationalForCompany && canActivate ? (
        <details
          className="rounded-xl border border-border bg-background/30 p-3 text-sm"
          open={showReapply}
          onToggle={(e) => setShowReapply((e.target as HTMLDetailsElement).open)}
        >
          <summary className="cursor-pointer font-semibold text-text-primary">
            بازاعمال Snapshot (پیشرفته)
          </summary>
          <p className="mt-2 text-xs text-text-secondary">
            همان نسخه عملیاتی را دوباره روی Live اعمال می‌کند — فقط در صورت نیاز فنی.
          </p>
          <PublishPreflightDisplay
            preflight={activatePreflightQuery.data ?? null}
            loading={activatePreflightQuery.isLoading}
            phase="ACTIVATE"
          />
          <label className="mt-2 flex items-start gap-2 text-sm text-text-secondary">
            <input
              type="checkbox"
              className="mt-1"
              checked={reapplyConfirm}
              onChange={(e) => setReapplyConfirm(e.target.checked)}
              disabled={activateCheckboxDisabled}
            />
            <span>بازاعمال را تأیید می‌کنم.</span>
          </label>
          {reapplyMutation.isError ? (
            <p className="mt-2 text-sm text-danger">
              {formatOrgStructureActivationError(reapplyMutation.error, "بازاعمال ناموفق بود.")}
            </p>
          ) : null}
          <Button
            type="button"
            variant="secondary"
            className="mt-2"
            disabled={!reapplyReady}
            onClick={() => reapplyMutation.mutate()}
          >
            {reapplyMutation.isPending ? "در حال بازاعمال…" : "بازاعمال Snapshot"}
          </Button>
        </details>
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

function SnapshotSummaryStrip({
  loading,
  content,
  onViewSnapshot,
}: {
  loading: boolean;
  content: OrgStructureVersionContent | undefined;
  onViewSnapshot: () => void;
}) {
  if (loading) {
    return (
      <p className="flex items-center gap-2 text-xs text-text-secondary">
        <LoaderCircle className="size-3.5 animate-spin" />
        در حال بارگذاری خلاصه Snapshot…
      </p>
    );
  }
  if (!content) {
    return (
      <button type="button" className="text-xs font-semibold text-primary" onClick={onViewSnapshot}>
        مشاهده Snapshot برای مرور محتوا
      </button>
    );
  }
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 bg-background/60 px-3 py-2 text-xs">
      <span className="text-text-secondary">
        {toFarsiNumber(String(content.departments.length))} واحد ·{" "}
        {toFarsiNumber(String(content.positions.length))} پست ·{" "}
        {toFarsiNumber(String(content.jobs.length))} شغل ·{" "}
        {toFarsiNumber(String(content.positionRelations.length))} رابطه
      </span>
      <button type="button" className="font-semibold text-primary" onClick={onViewSnapshot}>
        جزئیات Snapshot
      </button>
    </div>
  );
}

function ApproveFieldsBlock({
  decreeTodayMax,
  effectiveFrom,
  setEffectiveFrom,
  approveDateInFuture,
  resolutionReference,
  setResolutionReference,
  approvalNote,
  setApprovalNote,
}: {
  decreeTodayMax: string;
  effectiveFrom: string;
  setEffectiveFrom: (v: string) => void;
  approveDateInFuture: boolean;
  resolutionReference: string;
  setResolutionReference: (v: string) => void;
  approvalNote: string;
  setApprovalNote: (v: string) => void;
}) {
  return (
    <div className="space-y-2">
      <p className="text-xs text-text-secondary">
        تاریخ مصوبه تاریخ رسمی نسخه است (می‌تواند در گذشته باشد). تغییر Live فقط پس از انتشار و
        عملیاتی‌سازی انجام می‌شود.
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
        یادداشت تأیید
        <textarea
          className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
          rows={2}
          value={approvalNote}
          onChange={(e) => setApprovalNote(e.target.value)}
        />
      </label>
    </div>
  );
}

function ApprovalInfoReadonly({ version }: { version: OrgStructureVersionMeta }) {
  return (
    <div className="rounded-lg border border-border/70 bg-background/60 p-2 text-sm">
      <p className="text-xs font-bold text-text-primary">اطلاعات تأیید ثبت‌شده</p>
      <dl className="mt-2 grid gap-1 sm:grid-cols-2">
        <div>
          <dt className="text-[11px] text-text-secondary">تاریخ تأیید</dt>
          <dd>{version.approvedAt ? formatPersianDate(version.approvedAt.slice(0, 10)) : "—"}</dd>
        </div>
        <div>
          <dt className="text-[11px] text-text-secondary">تاریخ مصوبه</dt>
          <dd>{version.validFrom ? formatPersianDate(version.validFrom) : "—"}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-[11px] text-text-secondary">مرجع مصوبه</dt>
          <dd>{version.resolutionReference ?? "—"}</dd>
        </div>
      </dl>
    </div>
  );
}

function WorkflowPanelErrors({
  approveAndPublish,
  approveOnly,
  publish,
  activate,
}: {
  approveAndPublish: { isError: boolean; error: unknown };
  approveOnly: { isError: boolean; error: unknown };
  publish: { isError: boolean; error: unknown };
  activate: { isError: boolean; error: unknown };
}) {
  if (approveAndPublish.isError) {
    return (
      <p className="text-sm text-danger">
        {getApiErrorMessage(approveAndPublish.error, "تأیید یا انتشار ناموفق بود.")}
      </p>
    );
  }
  if (approveOnly.isError) {
    return (
      <p className="text-sm text-danger">
        {getApiErrorMessage(approveOnly.error, "تأیید ناموفق بود.")}
      </p>
    );
  }
  if (publish.isError) {
    return (
      <p className="text-sm text-danger">
        {getApiErrorMessage(publish.error, "انتشار ناموفق بود.")}
      </p>
    );
  }
  if (activate.isError) {
    return (
      <p className="text-sm text-danger">
        {formatOrgStructureActivationError(activate.error, "عملیاتی‌سازی ناموفق بود.")}
      </p>
    );
  }
  return null;
}

function PermissionHint({
  version,
  canApprove,
  canPublish,
  canActivate,
  hasPrimaryAction,
}: {
  version: OrgStructureVersionMeta;
  canApprove: boolean;
  canPublish: boolean;
  canActivate: boolean;
  hasPrimaryAction: boolean;
}) {
  if (version.status === "PROPOSED" && canApprove && !canPublish) {
    return (
      <p className="rounded-lg border border-border bg-background/60 px-3 py-2 text-sm text-text-secondary">
        مجوز <strong className="text-text-primary">تأیید</strong> دارید و می‌توانید نسخه را تأیید
        کنید؛ <strong className="text-text-primary">انتشار</strong> نیاز به مجوز جداگانه دارد و از
        این حساب در دسترس نیست.
      </p>
    );
  }
  if (version.status === "PROPOSED" && !canApprove) {
    return (
      <p className="rounded-lg border border-border bg-background/60 px-3 py-2 text-sm text-text-secondary">
        برای تأیید و انتشار به مجوز تصویب و انتشار نسخه ساختار نیاز دارید.
      </p>
    );
  }
  if (version.status === "APPROVED" && !canPublish) {
    return (
      <p className="rounded-lg border border-border bg-background/60 px-3 py-2 text-sm text-text-secondary">
        این نسخه تأیید شده است؛ برای انتشار به مجوز انتشار نسخه ساختار نیاز دارید.
      </p>
    );
  }
  if (isActivatableStatus(version.status) && !canActivate) {
    return (
      <p className="rounded-lg border border-border bg-background/60 px-3 py-2 text-sm text-text-secondary">
        برای عملیاتی‌سازی به مجوز انتشار/عملیاتی‌سازی نسخه نیاز دارید.
      </p>
    );
  }
  if (hasPrimaryAction) {
    return null;
  }
  return null;
}

function isActivatableStatus(status: string) {
  return status === "PUBLISHED" || status === "SUPERSEDED";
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
  const publicationLabel = orgStructureVersionStatusLabel[v.status] ?? v.status;

  return (
    <div className="grid gap-2 rounded-xl border border-border bg-background/40 p-3 text-sm sm:grid-cols-2">
      <div>
        <span className="text-text-secondary">شماره: </span>
        <span className="font-bold">{toFarsiNumber(String(v.versionNumber))}</span>
        <span className="mr-2 text-xs text-text-secondary">· انتشار: </span>
        <span className={`inline-flex text-xs font-semibold ${versionStatusClass(v.status)}`}>
          {publicationLabel}
        </span>
        {operationalBadge ? (
          <span
            className={`mr-2 inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
              v.isOperationalForCompany
                ? "bg-success/15 text-success"
                : "bg-warning/10 text-warning"
            }`}
          >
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
            <p className="text-[11px] text-text-secondary">تاریخ تأیید</p>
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