import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, getApiErrorMessage } from "../../../lib/api";
import type {
  OrgStructurePublishPreflight,
  OrgStructureVersionActivateResult,
  OrgStructureVersionMeta,
  OrgStructureVersionPublishResult,
} from "../../../lib/orgStructureVersionTypes";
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

export function VersionWorkflowSection({
  companyId,
  version,
  baseVersionLabel,
  onBack,
  onViewSnapshot,
}: {
  companyId: string;
  version: OrgStructureVersionMeta;
  baseVersionLabel: string | null;
  onBack: () => void;
  onViewSnapshot: () => void;
}) {
  const queryClient = useQueryClient();
  const [effectiveFrom, setEffectiveFrom] = useState(() =>
    version.validFrom ?? new Date().toISOString().slice(0, 10),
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
    },
  });

  const locked = version.status === "ARCHIVED";

  const canPublish =
    version.status === "APPROVED" &&
    !preflightQuery.data?.hasBlockingConflicts &&
    publishConfirm &&
    !publishMutation.isPending;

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
      />

      {version.status === "PROPOSED" ? (
        <div className="space-y-3 rounded-xl border border-primary/25 bg-primary/5 p-3">
          <h4 className="text-sm font-bold text-text-primary">تصویب نسخه</h4>
          <p className="text-xs text-text-secondary">
            پس از تصویب، محتوای Snapshot قفل می‌شود. تاریخ اثر مصوبه به‌صورت اطلاعات تاریخی
            ثبت می‌شود؛ اعمال عملیاتی جداگانه توسط مدیر انجام می‌شود.
          </p>
          <label className="block text-sm font-medium">
            تاریخ اثرگذاری *
            <input
              type="date"
              className="mt-1 w-full max-w-xs rounded-xl border border-border bg-background px-3 py-2 text-sm"
              value={effectiveFrom}
              onChange={(e) => setEffectiveFrom(e.target.value)}
            />
          </label>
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
            disabled={approveMutation.isPending || !effectiveFrom}
            onClick={() => approveMutation.mutate()}
          >
            {approveMutation.isPending ? "در حال تصویب…" : "تصویب نسخه"}
          </Button>
        </div>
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
              disabled={preflightQuery.data?.hasBlockingConflicts}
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
          <Button
            type="button"
            variant="primary"
            disabled={!canPublish || preflightQuery.isLoading}
            onClick={() => publishMutation.mutate()}
          >
            {publishMutation.isPending ? "در حال انتشار…" : "انتشار نسخه"}
          </Button>
        </div>
      ) : null}

      {isActivatable ? (
        <div className="space-y-3 rounded-xl border border-primary/25 bg-primary/5 p-3">
          <h4 className="text-sm font-bold text-text-primary">عملیاتی‌سازی ساختار</h4>
          <p className="text-xs text-text-secondary">
            Snapshot این نسخه روی جداول عملیاتی اعمال می‌شود. تاریخ بازه‌های ساختاری برابر{" "}
            <strong>امروز</strong> است؛ تاریخ اثر مصوبه (
            {version.validFrom ? formatPersianDate(version.validFrom) : "—"}) فقط اطلاعات
            تاریخی است.
          </p>
          <PublishPreflightDisplay
            preflight={activatePreflightQuery.data ?? null}
            loading={activatePreflightQuery.isLoading}
            phase="ACTIVATE"
          />
          {!version.isOperationalForCompany ? (
            <>
              <label className="flex items-start gap-2 text-sm text-text-secondary">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={activateConfirm}
                  onChange={(e) => setActivateConfirm(e.target.checked)}
                  disabled={activatePreflightQuery.data?.hasBlockingConflicts}
                />
                <span>تأیید می‌کنم این نسخه به‌عنوان ساختار عملیاتی شرکت اعمال شود.</span>
              </label>
              {activateMutation.isError ? (
                <p className="text-sm text-danger">
                  {getApiErrorMessage(activateMutation.error, "عملیاتی‌سازی ناموفق بود.")}
                </p>
              ) : null}
              {activateMutation.isSuccess && !activateMutation.data?.skipped ? (
                <p className="text-sm text-success">ساختار عملیاتی با موفقیت به‌روزرسانی شد.</p>
              ) : null}
              {activateMutation.isSuccess && activateMutation.data?.skipped ? (
                <p className="text-sm text-warning">{activateMutation.data.message}</p>
              ) : null}
              <Button
                type="button"
                variant="primary"
                disabled={
                  !activateConfirm ||
                  activateMutation.isPending ||
                  activatePreflightQuery.data?.hasBlockingConflicts ||
                  activatePreflightQuery.isLoading
                }
                onClick={() => activateMutation.mutate()}
              >
                {activateMutation.isPending ? "در حال اعمال…" : "عملیاتی کردن این نسخه"}
              </Button>
            </>
          ) : (
            <>
              <p className="text-sm text-success">این نسخه اکنون ساختار عملیاتی شرکت است.</p>
              <label className="flex items-start gap-2 text-sm text-text-secondary">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={reapplyConfirm}
                  onChange={(e) => setReapplyConfirm(e.target.checked)}
                />
                <span>
                  می‌خواهم Snapshot همین نسخه را دوباره روی ساختار عملیاتی بازاعمال کنم (تاریخ
                  ساختاری جدید از امروز).
                </span>
              </label>
              {reapplyMutation.isError ? (
                <p className="text-sm text-danger">
                  {getApiErrorMessage(reapplyMutation.error, "بازاعمال ناموفق بود.")}
                </p>
              ) : null}
              {reapplyMutation.isSuccess ? (
                <p className="text-sm text-success">بازاعمال Snapshot انجام شد.</p>
              ) : null}
              <Button
                type="button"
                variant="secondary"
                disabled={!reapplyConfirm || reapplyMutation.isPending}
                onClick={() => reapplyMutation.mutate()}
              >
                {reapplyMutation.isPending ? "در حال بازاعمال…" : "بازاعمال Snapshot عملیاتی"}
              </Button>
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
}: {
  version: OrgStructureVersionMeta;
  baseVersionLabel: string | null;
  onViewSnapshot: () => void;
}) {
  const operationalBadge = versionOperationalBadgeLabel(v);
  return (
    <div className="grid gap-2 rounded-xl border border-border bg-background/40 p-3 text-sm sm:grid-cols-2">
      <div>
        <span className="text-text-secondary">شماره: </span>
        <span className="font-bold">{toFarsiNumber(String(v.versionNumber))}</span>
        <span
          className={`mr-2 inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${versionStatusClass(v.status)}`}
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
      <button
        type="button"
        className="sm:col-span-2 text-right text-sm font-semibold text-primary"
        onClick={onViewSnapshot}
      >
        مشاهده Snapshot (فقط‌خواندنی)
      </button>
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
    <>
      <div>
        <span className="text-text-secondary">ایجاد: </span>
        {formatPersianDate(v.createdAt.slice(0, 10))}
        {v.createdByName ? ` — ${v.createdByName}` : ""}
      </div>
      <div>
        <span className="text-text-secondary">Snapshot تاریخ: </span>
        {formatPersianDate(v.captureAsOfDate)}
      </div>
      <div>
        <span className="text-text-secondary">تصویب: </span>
        {v.approvedAt ? formatPersianDate(v.approvedAt.slice(0, 10)) : "—"}
        {v.approvedByName ? ` — ${v.approvedByName}` : ""}
      </div>
      <div>
        <span className="text-text-secondary">انتشار: </span>
        {v.publishedAt ? formatPersianDate(v.publishedAt.slice(0, 10)) : "—"}
      </div>
      {v.operationalAppliedAt ? (
        <div>
          <span className="text-text-secondary">فعال‌سازی عملیاتی: </span>
          {formatPersianDate(v.operationalAppliedAt.slice(0, 10))}
        </div>
      ) : null}
      <div>
        <span className="text-text-secondary">تاریخ اثر: </span>
        {v.validFrom ? formatPersianDate(v.validFrom) : "—"}
        {v.validTo ? ` تا ${formatPersianDate(v.validTo)}` : ""}
      </div>
      <div>
        <span className="text-text-secondary">مصوبه: </span>
        {v.resolutionReference ?? "—"}
      </div>
      {baseVersionLabel ? (
        <div className="sm:col-span-2">
          <span className="text-text-secondary">نسخه مبنا (بازیابی): </span>
          {baseVersionLabel}
        </div>
      ) : null}
    </>
  );
}