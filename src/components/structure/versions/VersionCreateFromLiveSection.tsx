import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, getApiErrorMessage } from "../../../lib/api";
import type { OrgStructureVersionMeta } from "../../../lib/orgStructureVersionTypes";
import { Button } from "../../ui/Button";

export function VersionCreateFromLiveSection({
  companyId,
  onCreated,
  onCancel,
}: {
  companyId: string;
  onCreated: (version: OrgStructureVersionMeta) => void;
  onCancel: () => void;
}) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [resolutionReference, setResolutionReference] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
      if (!title.trim()) {
        throw new Error("عنوان نسخه الزامی است");
      }
      return (
        await api.post<{ success: true; data: OrgStructureVersionMeta }>(
          `/companies/${encodeURIComponent(companyId)}/org-structure/versions/from-live`,
          {
            title: title.trim(),
            description: description.trim() || null,
            resolutionReference: resolutionReference.trim() || null,
          },
        )
      ).data.data;
    },
    onSuccess: async (version) => {
      await queryClient.invalidateQueries({
        queryKey: ["company", companyId, "org-structure-versions"],
      });
      onCreated(version);
    },
  });

  return (
    <section className="space-y-3 rounded-2xl border border-border bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-bold text-text-primary">ثبت نسخه از ساختار جاری</h3>
        <button
          type="button"
          className="text-sm font-semibold text-primary"
          onClick={onCancel}
        >
          انصراف
        </button>
      </div>
      <p className="text-sm text-text-secondary">
        یک Snapshot از وضعیت فعلی شرکت با وضعیت «پیشنهادی» ذخیره می‌شود. تا زمان تصویب و
        انتشار، ساختار عملیاتی تغییر نمی‌کند.
      </p>
      <label className="block text-sm font-medium text-text-primary">
        عنوان نسخه *
        <input
          className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="مثلاً ساختار مصوب ۱۴۰۴"
        />
      </label>
      <label className="block text-sm font-medium text-text-primary">
        توضیحات
        <textarea
          className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </label>
      <label className="block text-sm font-medium text-text-primary">
        مرجع مصوبه (اختیاری)
        <input
          className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
          value={resolutionReference}
          onChange={(e) => setResolutionReference(e.target.value)}
        />
      </label>
      {mutation.isError ? (
        <p className="text-sm text-danger">
          {getApiErrorMessage(mutation.error, "ثبت نسخه ناموفق بود.")}
        </p>
      ) : null}
      <Button
        type="button"
        variant="primary"
        disabled={mutation.isPending || !title.trim()}
        onClick={() => mutation.mutate()}
      >
        {mutation.isPending ? "در حال ثبت…" : "ایجاد نسخه پیشنهادی"}
      </Button>
    </section>
  );
}