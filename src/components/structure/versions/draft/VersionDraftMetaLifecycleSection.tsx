import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getApiErrorMessage } from "../../../../lib/api";
import {
  deleteProposedOrgStructureVersion,
  patchDraftVersionMeta,
} from "../../../../lib/orgStructureVersionDraftApi";
import type { OrgStructureVersionMeta } from "../../../../lib/orgStructureVersionTypes";
import { Button } from "../../../ui/Button";
import { toFarsiNumber } from "../../../../utils/TofarsiNumber";

export function VersionDraftMetaLifecycleSection({
  companyId,
  version,
  canManage,
  compact = false,
  onDeleted,
}: {
  companyId: string;
  version: OrgStructureVersionMeta;
  canManage: boolean;
  compact?: boolean;
  onDeleted?: () => void;
}) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState(version.title);
  const [description, setDescription] = useState(version.description ?? "");
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  useEffect(() => {
    setTitle(version.title);
    setDescription(version.description ?? "");
    setDeleteConfirm(false);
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

  return (
    <div
      className={`space-y-3 rounded-xl border border-border bg-background/40 p-3 text-sm ${compact ? "" : ""}`}
    >
      {!compact ? (
        <p className="text-xs font-semibold text-text-secondary">
          متادیتای نسخه پیشنهادی {toFarsiNumber(String(version.versionNumber))}
        </p>
      ) : null}
      <label className="block font-medium text-text-primary">
        عنوان نسخه *
        <input
          className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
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
          className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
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

      <hr className="border-border" />

      <div className="space-y-2">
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
          onClick={() => {
            if (
              window.confirm(
                `نسخه پیشنهادی «${version.title}» (شماره ${version.versionNumber}) حذف شود؟ این عمل قابل بازگشت نیست.`,
              )
            ) {
              deleteMutation.mutate();
            }
          }}
        >
          {deleteMutation.isPending ? "در حال حذف…" : "حذف این پیش‌نویس"}
        </Button>
      </div>
    </div>
  );
}