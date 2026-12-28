import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../../../lib/api";
import { getOrgStructureVersionCreateErrorMessage } from "../../../lib/orgStructureVersionCreateErrors";
import type { OrgStructureVersionMeta } from "../../../lib/orgStructureVersionTypes";
import { Button } from "../../ui/Button";

export function VersionCreateFromBlankSection({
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

  const mutation = useMutation({
    mutationFn: async () => {
      if (!title.trim()) {
        throw new Error("عنوان نسخه الزامی است");
      }
      return (
        await api.post<{ success: true; data: OrgStructureVersionMeta }>(
          `/companies/${encodeURIComponent(companyId)}/org-structure/versions/from-blank`,
          {
            title: title.trim(),
            description: description.trim() || null,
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
      <div>
        <h3 className="text-base font-bold text-text-primary">نسخه پیشنهادی خالی</h3>
        <p className="mt-1 text-sm text-text-secondary">
          یک نسخهٔ مستقل با Snapshot خالی ایجاد می‌شود. واحدها و پست‌ها را در محیط طراحی اضافه
          کنید؛ ساختار عملیاتی شرکت تا زمان فعال‌سازی تغییر نمی‌کند.
        </p>
      </div>
      <label className="block text-sm font-medium text-text-primary">
        عنوان نسخه *
        <input
          className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="مثلاً پیش‌نویس بازطراحی ۱۴۰۴"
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
      {mutation.isError ? (
        <p className="text-sm text-danger">
          {getOrgStructureVersionCreateErrorMessage(mutation.error, "ایجاد نسخه ناموفق بود.")}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="primary"
          disabled={mutation.isPending}
          onClick={() => mutation.mutate()}
        >
          ایجاد و ورود به طراحی
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel}>
          انصراف
        </Button>
      </div>
    </section>
  );
}