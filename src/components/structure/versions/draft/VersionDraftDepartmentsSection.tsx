import { useEffect, useMemo, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { getApiErrorMessage } from "../../../../lib/api";
import {
  createDraftDepartment,
  deleteDraftDepartment,
  updateDraftDepartment,
} from "../../../../lib/orgStructureVersionDraftApi";
import type { OrgStructureVersionContent } from "../../../../lib/orgStructureVersionTypes";
import { DEPARTMENT_UNIT_ROLE_OPTIONS } from "../../../organization/departmentUnitRole";
import { DepartmentTreeView } from "../../DepartmentTreeView";
import { Button } from "../../../ui/Button";
import {
  type DraftDepartment,
  type DraftPosition,
  departmentManagerLabel,
  departmentParentOptions,
} from "./versionDraftEditorUtils";

type DeptFormState = {
  name: string;
  code: string;
  description: string;
  mission: string;
  process: string;
  supplementaryDescription: string;
  parentEntityId: string;
  organizationalLevelEntityId: string;
  managerPositionEntityId: string;
  unitRole: string;
  isSalesUnit: boolean;
  status: string;
};

function departmentToForm(dept: DraftDepartment): DeptFormState {
  return {
    name: dept.name,
    code: dept.code ?? "",
    description: dept.description ?? "",
    mission: dept.mission ?? "",
    process: dept.process ?? "",
    supplementaryDescription: dept.supplementaryDescription ?? "",
    parentEntityId: dept.parentEntityId ?? "",
    organizationalLevelEntityId: dept.organizationalLevelEntityId ?? "",
    managerPositionEntityId: dept.managerPositionEntityId ?? "",
    unitRole: dept.unitRole ?? "",
    isSalesUnit: dept.isSalesUnit,
    status: dept.status,
  };
}

function formsEqual(a: DeptFormState, b: DeptFormState): boolean {
  return (Object.keys(a) as (keyof DeptFormState)[]).every((key) => a[key] === b[key]);
}

function buildUpdatePayload(form: DeptFormState): Record<string, unknown> {
  return {
    name: form.name.trim(),
    code: form.code.trim() || null,
    description: form.description.trim() || null,
    mission: form.mission.trim() || null,
    process: form.process.trim() || null,
    supplementaryDescription: form.supplementaryDescription.trim() || null,
    parentEntityId: form.parentEntityId || null,
    organizationalLevelEntityId: form.organizationalLevelEntityId || null,
    managerPositionEntityId: form.managerPositionEntityId || null,
    unitRole: form.unitRole || null,
    isSalesUnit: form.isSalesUnit,
    status: form.status,
  };
}

export function VersionDraftDepartmentsSection({
  companyId,
  versionId,
  departments,
  positions,
  orgLevels,
  onMutated,
}: {
  companyId: string;
  versionId: string;
  departments: DraftDepartment[];
  positions: DraftPosition[];
  orgLevels: OrgStructureVersionContent["orgLevels"];
  onMutated: () => Promise<void>;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState<DeptFormState | null>(null);
  const [baseline, setBaseline] = useState<DeptFormState | null>(null);

  const [newName, setNewName] = useState("");
  const [newParentId, setNewParentId] = useState("");

  const selectedDept = useMemo(
    () => departments.find((d) => d.entityId === selectedId) ?? null,
    [departments, selectedId],
  );

  useEffect(() => {
    if (selectedId && !departments.some((d) => d.entityId === selectedId)) {
      setSelectedId(null);
    }
  }, [departments, selectedId]);

  useEffect(() => {
    if (!selectedId) {
      setForm(null);
      setBaseline(null);
    }
  }, [selectedId]);

  const isDirty = form && baseline ? !formsEqual(form, baseline) : false;

  const treeNodes = useMemo(
    () =>
      departments.map((d) => ({
        id: d.entityId,
        name: d.name,
        code: d.code,
        parentId: d.parentEntityId,
      })),
    [departments],
  );

  const parentOptions = useMemo(
    () => departmentParentOptions(departments, selectedId),
    [departments, selectedId],
  );

  const selectDepartment = (id: string) => {
    if (isDirty && selectedId && selectedId !== id) {
      const proceed = window.confirm(
        "تغییرات ذخیره‌نشدهٔ واحد جاری دور ریخته می‌شود. ادامه می‌دهید؟",
      );
      if (!proceed) {
        return;
      }
    }
    setSelectedId(id);
    const dept = departments.find((d) => d.entityId === id);
    if (dept) {
      const next = departmentToForm(dept);
      setForm(next);
      setBaseline(next);
    }
  };

  const createMutation = useMutation({
    mutationFn: () =>
      createDraftDepartment(companyId, versionId, {
        name: newName.trim(),
        status: "ACTIVE",
        parentEntityId: newParentId || null,
      }),
    onSuccess: async () => {
      setNewName("");
      setNewParentId("");
      await onMutated();
    },
  });

  const updateMutation = useMutation({
    mutationFn: () => {
      if (!selectedId || !form) {
        throw new Error("واحدی انتخاب نشده است");
      }
      return updateDraftDepartment(companyId, versionId, selectedId, buildUpdatePayload(form));
    },
    onSuccess: async (updated) => {
      const next = departmentToForm(updated);
      setForm(next);
      setBaseline(next);
      await onMutated();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (entityId: string) => deleteDraftDepartment(companyId, versionId, entityId),
    onSuccess: async (_, entityId) => {
      if (selectedId === entityId) {
        setSelectedId(null);
        setForm(null);
        setBaseline(null);
      }
      await onMutated();
    },
  });

  const managerSeatLabels = useMemo(() => {
    const map = new Map<string, string>();
    for (const d of departments) {
      if (d.managerPositionEntityId) {
        map.set(d.managerPositionEntityId, d.name);
      }
    }
    return map;
  }, [departments]);

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-surface p-4">
      <h3 className="font-bold text-text-primary">واحدها</h3>

      <div className="space-y-2 rounded-xl border border-dashed border-border bg-background/40 p-3">
        <p className="text-xs font-semibold text-text-secondary">افزودن واحد جدید</p>
        <div className="flex flex-wrap gap-2">
          <input
            className="min-w-[10rem] flex-1 rounded-xl border border-border bg-background px-3 py-2 text-sm"
            placeholder="نام واحد *"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <select
            className="min-w-[10rem] rounded-xl border border-border bg-background px-3 py-2 text-sm"
            value={newParentId}
            onChange={(e) => setNewParentId(e.target.value)}
          >
            <option value="">بدون والد (ریشه)</option>
            {departments.map((d) => (
              <option key={d.entityId} value={d.entityId}>
                {d.name}
              </option>
            ))}
          </select>
          <Button
            type="button"
            variant="primary"
            disabled={!newName.trim() || createMutation.isPending}
            onClick={() => createMutation.mutate()}
          >
            افزودن
          </Button>
        </div>
        {createMutation.isError ? (
          <p className="text-xs text-danger">
            {getApiErrorMessage(createMutation.error, "ایجاد واحد ناموفق بود.")}
          </p>
        ) : null}
      </div>

      <DepartmentTreeView
        departments={treeNodes}
        selectedId={selectedId}
        onSelect={selectDepartment}
      />

      {selectedDept && form ? (
        <div className="space-y-3 rounded-xl border border-primary/20 bg-background/50 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-bold text-text-primary">ویرایش: {selectedDept.name}</p>
            {isDirty ? (
              <span className="text-xs font-semibold text-warning">تغییرات ذخیره نشده</span>
            ) : null}
          </div>
          <p className="text-xs text-text-secondary">{departmentManagerLabel(selectedDept, positions)}</p>

          <MotionFields form={form} setForm={setForm} />

          <label className="block text-sm">
            واحد والد
            <select
              className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
              value={form.parentEntityId}
              onChange={(e) => setForm({ ...form, parentEntityId: e.target.value })}
            >
              <option value="">بدون والد (ریشه)</option>
              {parentOptions
                .filter((d) => d.entityId !== selectedId)
                .map((d) => (
                  <option key={d.entityId} value={d.entityId}>
                    {d.name}
                  </option>
                ))}
            </select>
          </label>

          <label className="block text-sm">
            رده سازمانی (از Snapshot)
            <select
              className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
              value={form.organizationalLevelEntityId}
              onChange={(e) =>
                setForm({ ...form, organizationalLevelEntityId: e.target.value })
              }
              disabled={orgLevels.length === 0}
            >
              <option value="">{orgLevels.length === 0 ? "رده‌ای در نسخه نیست" : "بدون رده"}</option>
              {orgLevels.map((level) => (
                <option key={level.entityId} value={level.entityId}>
                  {level.name} ({level.code})
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm">
            نقش واحد
            <select
              className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
              value={form.unitRole}
              onChange={(e) => setForm({ ...form, unitRole: e.target.value })}
            >
              <option value="">بدون نقش</option>
              {DEPARTMENT_UNIT_ROLE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm">
            پست مدیر واحد
            <select
              className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
              value={form.managerPositionEntityId}
              onChange={(e) =>
                setForm({ ...form, managerPositionEntityId: e.target.value })
              }
            >
              <option value="">خالی (بدون پست مدیر)</option>
              {positions.map((p) => {
                const seat = managerSeatLabels.get(p.entityId);
                const seatNote =
                  seat && seat !== selectedDept.name ? ` — صندلی واحد «${seat}»` : "";
                return (
                  <option key={p.entityId} value={p.entityId}>
                    {p.title}
                    {p.departmentName ? ` · ${p.departmentName}` : ""}
                    {seatNote}
                  </option>
                );
              })}
            </select>
          </label>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.isSalesUnit}
              onChange={(e) => setForm({ ...form, isSalesUnit: e.target.checked })}
            />
            واحد فروش (فقط یک واحد در نسخه)
          </label>

          <label className="block text-sm">
            وضعیت
            <select
              className="mt-1 w-full max-w-xs rounded-xl border border-border bg-background px-3 py-2 text-sm"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option value="ACTIVE">فعال</option>
              <option value="INACTIVE">غیرفعال</option>
            </select>
          </label>

          {updateMutation.isError ? (
            <p className="text-xs text-danger">
              {getApiErrorMessage(updateMutation.error, "ذخیره واحد ناموفق بود.")}
            </p>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="primary"
              disabled={!form.name.trim() || !isDirty || updateMutation.isPending}
              onClick={() => updateMutation.mutate()}
            >
              ذخیره تغییرات واحد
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
                const hasChildren = departments.some(
                  (d) => d.parentEntityId === selectedId,
                );
                const msg = hasChildren
                  ? "این واحد زیرواحد دارد؛ ابتدا زیرواحدها را منتقل یا حذف کنید."
                  : `واحد «${selectedDept.name}» و پست‌های وابسته از این نسخه حذف شوند؟`;
                if (hasChildren) {
                  window.alert(msg);
                  return;
                }
                if (window.confirm(msg) && selectedId) {
                  deleteMutation.mutate(selectedId);
                }
              }}
            >
              حذف واحد
            </button>
          </div>
          {deleteMutation.isError ? (
            <p className="text-xs text-danger">
              {getApiErrorMessage(deleteMutation.error, "حذف واحد ناموفق بود.")}
            </p>
          ) : null}
        </div>
      ) : (
        <p className="text-sm text-text-secondary">برای ویرایش، یک واحد را از درخت انتخاب کنید.</p>
      )}
    </section>
  );
}

function MotionFields({
  form,
  setForm,
}: {
  form: DeptFormState;
  setForm: (f: DeptFormState) => void;
}) {
  const field = (
    key: keyof Pick<
      DeptFormState,
      "name" | "code" | "description" | "mission" | "process" | "supplementaryDescription"
    >,
    label: string,
    multiline = false,
  ) => (
    <label className="block text-sm sm:col-span-2" key={key}>
      {label}
      {multiline ? (
        <textarea
          className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
          rows={2}
          value={form[key]}
          onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        />
      ) : (
        <input
          className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
          value={form[key]}
          onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        />
      )}
    </label>
  );

  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {field("name", "نام واحد *")}
      {field("code", "کد")}
      {field("description", "توضیحات", true)}
      {field("mission", "ماموریت", true)}
      {field("process", "فرایند", true)}
      {field("supplementaryDescription", "توضیحات تکمیلی", true)}
    </div>
  );
}