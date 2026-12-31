import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { api, getApiErrorMessage } from "../../../lib/api";
import type { OrgStructureVersionMeta } from "../../../lib/orgStructureVersionTypes";
import { orgStructureVersionStatusLabel } from "../../../lib/orgStructureVersionLabels";
import {
  canEnableActivateAction,
  formatOrgStructureActivationError,
  isPreflightCheckboxDisabled,
} from "../../../lib/orgStructureVersionWorkflowUi";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";
import { Button } from "../../ui/Button";
import { Modal } from "../../ui/Modal";
import { PublishPreflightDisplay } from "./PublishPreflightDisplay";
import type { OrgStructurePublishPreflight } from "../../../lib/orgStructureVersionTypes";

export function ActivateOrgStructureVersionDialog({
  companyId,
  targetVersion,
  currentOperationalVersion,
  isOpen,
  onClose,
  onActivated,
}: {
  companyId: string;
  targetVersion: OrgStructureVersionMeta | null;
  currentOperationalVersion: OrgStructureVersionMeta | null;
  isOpen: boolean;
  onClose: () => void;
  onActivated?: () => void;
}) {
  const queryClient = useQueryClient();
  const [confirm, setConfirm] = useState(false);
  const versionId = targetVersion?.id;

  const preflightQuery = useQuery({
    queryKey: ["company", companyId, "org-structure-activate-preflight", versionId],
    enabled: isOpen && Boolean(companyId && versionId),
    queryFn: async () =>
      (
        await api.get<{ success: true; data: OrgStructurePublishPreflight }>(
          `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(versionId!)}/activate-preflight`,
        )
      ).data.data,
  });

  const activateMutation = useMutation({
    mutationFn: async () => {
      if (!versionId) {
        throw new Error("نسخه مشخص نیست.");
      }
      return (
        await api.post<{ success: true; data: unknown }>(
          `/companies/${encodeURIComponent(companyId)}/org-structure/versions/${encodeURIComponent(versionId)}/activate`,
          {},
        )
      ).data.data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["company", companyId, "org-structure-versions"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["company", companyId, "structure-placement"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["company", companyId, "structure-step-completion"],
      });
      onActivated?.();
      onClose();
      setConfirm(false);
    },
  });

  const blocking = preflightQuery.data?.hasBlockingConflicts === true;
  const ready = canEnableActivateAction({
    preflightLoading: preflightQuery.isLoading,
    preflightSuccess: preflightQuery.isSuccess,
    preflightError: preflightQuery.isError,
    hasBlockingConflicts: blocking,
    activateConfirm: confirm,
    activatePending: activateMutation.isPending,
  });

  if (!targetVersion) {
    return null;
  }

  const currentLabel = currentOperationalVersion
    ? `نسخه ${toFarsiNumber(String(currentOperationalVersion.versionNumber))} «${currentOperationalVersion.title}»`
    : "هنوز نسخه عملیاتی ثبت نشده";

  const targetLabel = `نسخه ${toFarsiNumber(String(targetVersion.versionNumber))} «${targetVersion.title}»`;

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        if (!activateMutation.isPending) {
          onClose();
          setConfirm(false);
        }
      }}
      title="فعال‌سازی نسخه دیگر"
      description="ساختار عملیاتی شرکت مطابق Snapshot نسخه انتخاب‌شده تغییر می‌کند."
      size="lg"
      closeDisabled={activateMutation.isPending}
      footer={
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={activateMutation.isPending}
            onClick={onClose}
          >
            انصراف
          </Button>
          <Button type="button" variant="primary" disabled={!ready} onClick={() => activateMutation.mutate()}>
            {activateMutation.isPending ? "در حال فعال‌سازی…" : "فعال‌سازی"}
          </Button>
        </div>
      }
    >
      <div className="space-y-4 text-sm text-text-secondary">
        <p>
          با فعال‌سازی این نسخه، ساختار عملیاتی فعلی شرکت مطابق Snapshot نسخه انتخاب‌شده تغییر
          خواهد کرد.
        </p>
        <dl className="grid gap-2 rounded-xl border border-border bg-background/40 p-3 text-xs">
          <div>
            <dt className="font-semibold text-text-primary">نسخه عملیاتی فعلی</dt>
            <dd className="mt-0.5">{currentLabel}</dd>
          </div>
          <div>
            <dt className="font-semibold text-text-primary">نسخه مقصد</dt>
            <dd className="mt-0.5">
              {targetLabel}
              <span className="mr-2 text-text-secondary">
                (
                {orgStructureVersionStatusLabel[targetVersion.status] ?? targetVersion.status}
                )
              </span>
            </dd>
          </div>
        </dl>
        <ul className="list-disc pr-5 text-xs leading-6">
          <li>نسخه جدیدی ایجاد نمی‌شود.</li>
          <li>وضعیت و تاریخچه انتشار (منتشرشده / جایگزین‌شده) تغییر نمی‌کند.</li>
          <li>جداول ساختار عملیاتی (Live) و انتساب‌های Snapshot اعمال‌شده به‌روز می‌شوند.</li>
        </ul>

        <PublishPreflightDisplay
          preflight={preflightQuery.data ?? null}
          loading={preflightQuery.isLoading}
          error={preflightQuery.isError}
          phase="ACTIVATE"
          versionStatus={targetVersion.status}
          canCreateVersion={false}
          suppressCorrectionCtas
          errorMessage={getApiErrorMessage(
            preflightQuery.error,
            "بررسی قبل از فعال‌سازی ناموفق بود.",
          )}
        />

        <label className="flex items-start gap-2 text-sm text-text-secondary">
          <input
            type="checkbox"
            className="mt-1"
            checked={confirm}
            onChange={(e) => setConfirm(e.target.checked)}
            disabled={isPreflightCheckboxDisabled({
              preflightLoading: preflightQuery.isLoading,
              preflightError: preflightQuery.isError,
              preflightSuccess: preflightQuery.isSuccess,
              hasBlockingConflicts: blocking,
            })}
          />
          <span>تأیید می‌کنم ساختار عملیاتی شرکت مطابق Snapshot این نسخه اعمال شود.</span>
        </label>

        {activateMutation.isError ? (
          <p className="rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-xs text-danger">
            {formatOrgStructureActivationError(activateMutation.error, "فعال‌سازی ناموفق بود.")}
          </p>
        ) : null}

        {preflightQuery.isLoading ? (
          <p className="flex items-center gap-2 text-xs">
            <LoaderCircle className="size-4 animate-spin" />
            در حال بررسی اختلاف با ساختار عملیاتی…
          </p>
        ) : null}
      </div>
    </Modal>
  );
}