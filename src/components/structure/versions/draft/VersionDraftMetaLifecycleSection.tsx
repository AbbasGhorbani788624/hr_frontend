import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getApiErrorMessage } from "../../../../lib/api";
import {
  deleteProposedOrgStructureVersion,
  patchDraftVersionMeta,
} from "../../../../lib/orgStructureVersionDraftApi";
import type { OrgStructureVersionMeta } from "../../../../lib/orgStructureVersionTypes";
import { Button } from "../../../ui/Button";
import { Modal } from "../../../ui/Modal";
import { toFarsiNumber } from "../../../../utils/TofarsiNumber";

export function VersionDraftMetaLifecycleSection({
  companyId,
  version,
  canManage,
  compact = false,
  layout = "inline",
  showDeleteZone = true,
  onDeleted,
}: {
  companyId: string;
  version: OrgStructureVersionMeta;
  canManage: boolean;
  compact?: boolean;
  /** settings-panel: meta + حذف جدا از ویرایشگر؛ inline: فرم کامل (قدیمی/گردش کار) */
  layout?: "inline" | "settings-panel" | "compact";
  showDeleteZone?: boolean;
  onDeleted?: () => void;
}) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState(version.title);
  const [description, setDescription] = useState(version.description ?? "");
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);

  useEffect(() => {
    setTitle(version.title);
    setDescription(version.description ?? "");
    setDeleteConfirm(false);
    setDeleteModalOpen(false);
  }, [version.id, version.title, version.description]);

  const isProposed = version.status === "PROPOSED";
  const titleInvalid = !title.trim();
  const metaDirty =
    title.trim() !== version.title.trim() ||
    (description.trim() || null) !== (version.description?.trim() || null);

  const invalidateVersionQueries = async () => {
    await queryClient.invalidateQueries({
      queryKey: ["company", companyId, "org-structure-versions"],
    });
    await queryClient.invalidateQueries({
      queryKey: ["company", companyId, "org-structure-draft-content", version.id],
    });
  };

  const patchMutation = useMutation({
    mutationFn: () =>
      patchDraftVersionMeta(companyId, version.id, {
        title: title.trim(),
        description: description.trim() || null,
      }),
    onSuccess: async (data) => {
      setTitle(data.title);
      setDescription(data.description ?? "");
      await invalidateVersionQueries();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteProposedOrgStructureVersion(companyId, version.id),
    onSuccess: async () => {
      setDeleteModalOpen(false);
      setDeleteConfirm(false);
      await invalidateVersionQueries();
      onDeleted?.();
    },
  });

  if (!isProposed) {
    return (
      <div className="rounded-xl border border-border bg-background/40 p-3 text-sm">
        <p className="font-medium text-text-primary">{version.title}</p>
        {version.description ? (
          <p className="mt-1 text-text-secondary">{version.description}</p>
        ) : null}
        <p className="mt-2 text-xs text-text-secondary">
          ویرایش عنوان و توضیحات فقط برای نسخه‌های پیشنهادی (PROPOSED) امکان‌پذیر است.
        </p>
      </div>
    );
  }

  if (!canManage) {
    return (
      <div className="rounded-xl border border-border bg-background/40 p-3 text-sm">
        <p className="font-medium text-text-primary">{version.title}</p>
        {version.description ? (
          <p className="mt-1 text-text-secondary">{version.description}</p>
        ) : null}
        <p className="mt-2 text-xs text-text-secondary">
          برای ویرایش متادیتا یا حذف پیش‌نویس به مجوز ثبت/ویرایش ساختار نیاز دارید.
        </p>
      </div>
    );
  }

  const isSettingsPanel = layout === "settings-panel";
  const showCompactHeader = compact || layout === "compact";

  return (
    <div
      className={`space-y-3 rounded-xl border text-sm ${
        isSettingsPanel
          ? "border-border bg-surface p-4 shadow-sm"
          : "border-border bg-background/40 p-3"
      }`}
    >
      {isSettingsPanel ? (
        <p className="text-sm font-bold text-text-primary">تنظیمات نسخه پیشنهادی</p>
      ) : !showCompactHeader ? (
        <p className="text-xs font-semibold text-text-secondary">
          اطلاعات نسخه {toFarsiNumber(String(version.versionNumber))}
        </p>
      ) : null}
      <label className="block font-medium text-text-primary">
        عنوان نسخه *
        <input
          className="mt-1 w-full rounded-xl border border-border bg-input px-3 py-2 text-sm"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={200}
        />
      </label>
      {titleInvalid ? (
        <p className="text-xs text-danger">عنوان نمی‌تواند خالی باشد.</p>
      ) : null}
      <label className="block font-medium text-text-primary">
        توضیحات
        <textarea
          className="mt-1 w-full rounded-xl border border-border bg-input px-3 py-2 text-sm"
          rows={compact ? 2 : 3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={5000}
        />
      </label>
      {patchMutation.isError ? (
        <p className="text-xs text-danger">
          {getApiErrorMessage(patchMutation.error, "ذخیره متادیتا ناموفق بود.")}
        </p>
      ) : null}
      {patchMutation.isSuccess ? (
        <p className="text-xs text-success">متادیتا ذخیره شد.</p>
      ) : null}
      <Button
        type="button"
        variant="primary"
        disabled={titleInvalid || !metaDirty || patchMutation.isPending}
        onClick={() => patchMutation.mutate()}
      >
        {patchMutation.isPending ? "در حال ذخیره…" : "ذخیره عنوان و توضیحات"}
      </Button>

      {showDeleteZone ? <hr className="border-border" /> : null}

      {showDeleteZone ? (
      <div className={`space-y-2 ${isSettingsPanel ? "rounded-xl border border-danger/25 bg-danger/5 p-3" : ""}`}>
        <p className="text-xs font-semibold text-danger">حذف پیش‌نویس</p>
        <p className="text-xs text-text-secondary">
          با حذف، نسخه پیشنهادی {toFarsiNumber(String(version.versionNumber))} و تمام Snapshot آن
          برای همیشه از فهرست حذف می‌شود. ساختار عملیاتی شرکت تغییر نمی‌کند.
        </p>
        <label className="flex items-start gap-2 text-xs text-text-secondary">
          <input
            type="checkbox"
            className="mt-0.5"
            checked={deleteConfirm}
            onChange={(e) => setDeleteConfirm(e.target.checked)}
          />
          <span>می‌خواهم این پیش‌نویس را حذف کنم.</span>
        </label>
        {deleteMutation.isError ? (
          <p className="text-xs text-danger">
            {getApiErrorMessage(deleteMutation.error, "حذف نسخه ناموفق بود.")}
          </p>
        ) : null}
        <Button
          type="button"
          variant="secondary"
          className="border-danger/40 text-danger hover:bg-danger/5"
          disabled={!deleteConfirm || deleteMutation.isPending}
          onClick={() => setDeleteModalOpen(true)}
        >
          حذف این پیش‌نویس
        </Button>
      </div>
      ) : null}

      <Modal
        isOpen={deleteModalOpen}
        title="حذف پیش‌نویس نسخه ساختار"
        description="این عمل قابل بازگشت نیست."
        size="sm"
        onClose={() => {
          if (!deleteMutation.isPending) {
            setDeleteModalOpen(false);
          }
        }}
        closeDisabled={deleteMutation.isPending}
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              disabled={deleteMutation.isPending}
              onClick={() => setDeleteModalOpen(false)}
            >
              انصراف
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={deleteMutation.isPending}
              onClick={() => deleteMutation.mutate()}
            >
              {deleteMutation.isPending ? "در حال حذف…" : "حذف پیش‌نویس"}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-6 text-text-secondary">
          نسخه پیشنهادی «{version.title}» (شماره{" "}
          {toFarsiNumber(String(version.versionNumber))}) حذف شود؟ Snapshot این نسخه برای همیشه از
          فهرست پاک می‌شود و ساختار عملیاتی شرکت تغییر نمی‌کند.
        </p>
        {deleteMutation.isError ? (
          <p className="mt-3 text-sm text-danger" role="alert">
            {getApiErrorMessage(deleteMutation.error, "حذف نسخه ناموفق بود.")}
          </p>
        ) : null}
      </Modal>
    </div>
  );
}