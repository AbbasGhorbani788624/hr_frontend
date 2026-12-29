import { useEffect, useMemo, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { getApiErrorMessage } from "../../../../lib/api";
import {
  createDraftPosition,
  deleteDraftPosition,
  updateDraftPosition,
} from "../../../../lib/orgStructureVersionDraftApi";
import {
  managementLevels,
  positionTypes,
  type ManagementLevel,
  type PositionType,
} from "../../../positions/positionSchema";
import { Button } from "../../../ui/Button";
import { type DraftDepartment, type DraftPosition } from "./versionDraftEditorUtils";

const positionTypeLabels: Record<PositionType, string> = {
  MANAGERIAL: "مدیریتی",
  SUPERVISORY: "سرپرستی",
  EXPERT: "متخصص",
  OPERATIONAL: "عملیاتی",
  ADMINISTRATIVE: "اداری",
  SUPPORT: "پشتیبانی",
  TRAINEE: "کارآموز",
};

const managementLevelLabels: Record<ManagementLevel, string> = {
  TOP: "عالی",
  MIDDLE: "میانی",
  FIRST_LINE: "اول",
};

type PosFormState = {
  title: string;
  positionCode: string;
  purpose: string;
  description: string;
  positionType: string;
  managementLevel: string;
  capacity: string;
  isManagerial: boolean;
  status: string;
  departmentEntityId: string;
};

function positionToForm(p: DraftPosition): PosFormState {
  return {
    title: p.title,
    positionCode: p.positionCode,
    purpose: p.purpose ?? "",
    description: p.description ?? "",
    positionType: p.positionType ?? (p.isManagerial ? "MANAGERIAL" : ""),
    managementLevel: p.managementLevel ?? "",
    capacity: String(p.capacity),
    isManagerial: p.isManagerial,
    status: p.status,
    departmentEntityId: p.departmentEntityId ?? "",
  };
}

function formsEqual(a: PosFormState, b: PosFormState): boolean {
  return (Object.keys(a) as (keyof PosFormState)[]).every((key) => a[key] === b[key]);
}

function buildPositionPayload(form: PosFormState): Record<string, unknown> {
  const cap = Number(form.capacity);
  const positionType = form.positionType || null;
  const isManagerial = form.isManagerial || positionType === "MANAGERIAL";
  return {
    title: form.title.trim(),
    positionCode: form.positionCode.trim() || undefined,
    purpose: form.purpose.trim() || null,
    description: form.description.trim() || null,
    positionType,
    managementLevel: form.managementLevel || null,
    capacity: Number.isFinite(cap) && cap > 0 ? cap : 1,
    isManagerial,
    status: form.status,
    departmentEntityId: form.departmentEntityId || null,
  };
}

export function VersionDraftPositionsSection({
  companyId,
  versionId,
  departments,
  positions,
  onMutated,
}: {
  companyId: string;
  versionId: string;
  departments: DraftDepartment[];
  positions: DraftPosition[];
  onMutated: () => Promise<void>;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState<PosFormState | null>(null);
  const [baseline, setBaseline] = useState<PosFormState | null>(null);

  const [newTitle, setNewTitle] = useState("");
  const [newDeptId, setNewDeptId] = useState("");

  const selectedPos = useMemo(
    () => positions.find((p) => p.entityId === selectedId) ?? null,
    [positions, selectedId],
  );

  useEffect(() => {
    if (selectedId && !positions.some((p) => p.entityId === selectedId)) {
      setSelectedId(null);
    }
  }, [positions, selectedId]);

  useEffect(() => {
    if (!selectedId) {
      setForm(null);
      setBaseline(null);
    }
  }, [selectedId]);

  const isDirty = form && baseline ? !formsEqual(form, baseline) : false;

  const selectPosition = (id: string) => {
    if (isDirty && selectedId && selectedId !== id) {
      const proceed = window.confirm(
        "تغییرات ذخیره‌نشدهٔ پست جاری دور ریخته می‌شود. ادامه می‌دهید؟",
      );
      if (!proceed) {
        return;
      }
    }
    setSelectedId(id);
    const pos = positions.find((p) => p.entityId === id);
    if (pos) {
      const next = positionToForm(pos);
      setForm(next);
      setBaseline(next);
    }
  };

  const createMutation = useMutation({
    mutationFn: () =>
      createDraftPosition(companyId, versionId, {
        title: newTitle.trim(),
        departmentEntityId: newDeptId || null,
        status: "ACTIVE",
        capacity: 1,
      }),
    onSuccess: async () => {
      setNewTitle("");
      setNewDeptId("");
      await onMutated();
    },
  });

  const updateMutation = useMutation({
    mutationFn: () => {
      if (!selectedId || !form) {
        throw new Error("پستی انتخاب نشده است");
      }
      return updateDraftPosition(companyId, versionId, selectedId, buildPositionPayload(form));
    },
    onSuccess: async (updated) => {
      const next = positionToForm(updated);
      setForm(next);
      setBaseline(next);
      await onMutated();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (entityId: string) => deleteDraftPosition(companyId, versionId, entityId),
    onSuccess: async (_, entityId) => {
      if (selectedId === entityId) {
        setSelectedId(null);
        setForm(null);
        setBaseline(null);
      }
      await onMutated();
    },
  });

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-surface p-4">
      <h3 className="font-bold text-text-primary">پست‌ها</h3>

      <div className="space-y-2 rounded-xl border border-dashed border-border bg-background/40 p-3">
        <p className="text-xs font-semibold text-text-secondary">افزودن پست جدید</p>
        <div className="grid gap-2 sm:grid-cols-3">
          <input
            className="rounded-xl border border-border bg-background px-3 py-2 text-sm sm:col-span-2"
            placeholder="عنوان پست *"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
          />
          <select
            className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
            value={newDeptId}
            onChange={(e) => setNewDeptId(e.target.value)}
          >
            <option value="">بدون واحد</option>
            {departments.map((d) => (
              <option key={d.entityId} value={d.entityId}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
        <Button
          type="button"
          variant="primary"
          disabled={!newTitle.trim() || createMutation.isPending}
          onClick={() => createMutation.mutate()}
        >
          افزودن پست
        </Button>
        {createMutation.isError ? (
          <p className="text-xs text-danger">
            {getApiErrorMessage(createMutation.error, "ایجاد پست ناموفق بود.")}
          </p>
        ) : null}
      </div>

      <ul className="max-h-56 divide-y divide-border overflow-auto rounded-xl border border-border text-sm">
        {positions.length === 0 ? (
          <li className="px-3 py-4 text-text-secondary">هنوز پستی در این نسخه نیست.</li>
        ) : (
          positions.map((p) => (
            <li key={p.entityId}>
              <button
                type="button"
                className={`flex w-full flex-wrap items-baseline justify-between gap-2 px-3 py-2 text-right hover:bg-background ${
                  selectedId === p.entityId ? "bg-primary/10" : ""
                }`}
                onClick={() => selectPosition(p.entityId)}
              >
                <span className="font-medium text-text-primary">{p.title}</span>
                <span className="text-xs text-text-secondary">
                  {p.positionCode}
                  {p.departmentName ? ` · ${p.departmentName}` : " · بدون واحد"}
                  {p.isManagerial ? " · مدیریتی" : ""}
                </span>
              </button>
            </li>
          ))
        )}
      </ul>

      {selectedPos && form ? (
        <div className="space-y-3 rounded-xl border border-primary/20 bg-background/50 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-bold text-text-primary">ویرایش پست</p>
            {isDirty ? (
              <span className="text-xs font-semibold text-warning">تغییرات ذخیره نشده</span>
            ) : null}
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <label className="block text-sm sm:col-span-2">
              عنوان *
              <input
                className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </label>
            <label className="block text-sm">
              کد پست
              <input
                className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                value={form.positionCode}
                onChange={(e) => setForm({ ...form, positionCode: e.target.value })}
              />
            </label>
            <label className="block text-sm">
              ظرفیت
              <input
                type="number"
                min={1}
                className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                value={form.capacity}
                onChange={(e) => setForm({ ...form, capacity: e.target.value })}
              />
            </label>
            <label className="block text-sm">
              واحد سازمانی
              <select
                className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                value={form.departmentEntityId}
                onChange={(e) =>
                  setForm({ ...form, departmentEntityId: e.target.value })
                }
              >
                <option value="">بدون واحد</option>
                {departments.map((d) => (
                  <option key={d.entityId} value={d.entityId}>
                    {d.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              نوع پست
              <select
                className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                value={form.positionType}
                onChange={(e) => {
                  const positionType = e.target.value;
                  setForm({
                    ...form,
                    positionType,
                    isManagerial: positionType === "MANAGERIAL" || form.isManagerial,
                  });
                }}
              >
                <option value="">بدون نوع</option>
                {positionTypes.map((t) => (
                  <option key={t} value={t}>
                    {positionTypeLabels[t]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              سطح مدیریت
              <select
                className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                value={form.managementLevel}
                onChange={(e) => setForm({ ...form, managementLevel: e.target.value })}
              >
                <option value="">بدون سطح</option>
                {managementLevels.map((l) => (
                  <option key={l} value={l}>
                    {managementLevelLabels[l]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm sm:col-span-2">
              هدف پست
              <textarea
                className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                rows={2}
                value={form.purpose}
                onChange={(e) => setForm({ ...form, purpose: e.target.value })}
              />
            </label>
            <label className="block text-sm sm:col-span-2">
              توضیحات
              <textarea
                className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </label>
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <input
                type="checkbox"
                checked={form.isManagerial}
                onChange={(e) => setForm({ ...form, isManagerial: e.target.checked })}
              />
              پست مدیریتی
            </label>
            <label className="block text-sm">
              وضعیت
              <select
                className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="ACTIVE">فعال</option>
                <option value="INACTIVE">غیرفعال</option>
              </select>
            </label>
          </div>

          {updateMutation.isError ? (
            <p className="text-xs text-danger">
              {getApiErrorMessage(updateMutation.error, "ذخیره پست ناموفق بود.")}
            </p>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="primary"
              disabled={!form.title.trim() || !isDirty || updateMutation.isPending}
              onClick={() => updateMutation.mutate()}
            >
              ذخیره تغییرات پست
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={!isDirty}
              onClick={() => baseline && setForm({ ...baseline })}
            >
              بازنشانی فرم
            </Button>
            <button
              type="button"
              className="text-xs font-semibold text-danger"
              disabled={deleteMutation.isPending}
              onClick={() => {
                if (
                  selectedId &&
                  window.confirm(
                    `پست «${selectedPos.title}» از این نسخه حذف شود؟ روابط وابسته نیز حذف می‌شوند.`,
                  )
                ) {
                  deleteMutation.mutate(selectedId);
                }
              }}
            >
              حذف پست
            </button>
          </div>
          {deleteMutation.isError ? (
            <p className="text-xs text-danger">
              {getApiErrorMessage(deleteMutation.error, "حذف پست ناموفق بود.")}
            </p>
          ) : null}
        </div>
      ) : (
        <p className="text-sm text-text-secondary">برای ویرایش، یک پست را از فهرست انتخاب کنید.</p>
      )}
    </section>
  );
}