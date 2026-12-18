import { Select } from "../ui/Select";
import { SearchableDepartmentParentSelect } from "./SearchableDepartmentParentSelect";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle, Pencil, Plus, Power, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { PaginationControls } from "../ui/PaginationControls";
import { TableActionButton } from "../ui/TableActionButton";
import {
  dataTableBodyCellClassName,
  dataTableClassName,
  dataTableHeadCellClassName,
} from "../ui/tableStyles";
import { Input } from "../ui/Input";
import { Textarea } from "../ui/Textarea";
import {
  DebouncedSearchField,
  useDebouncedSearch,
} from "../../hooks/useDebouncedSearch";
import { Modal } from "../ui/Modal";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import { OrganizationalLevelsPanel } from "./OrganizationalLevelsPanel";
import {
  QuickCreateManagerPositionModal,
  type QuickCreatedPosition,
} from "./QuickCreateManagerPositionModal";
import {
  departmentManagerStatusLabel,
  formatManagerPerson,
} from "./orgStructureLabels";

const MANAGER_POSITION_QUICK_CREATE = "__quick_create_manager_position__";

type Department = {
  id: string;
  name: string;
  code: string | null;
  description: string | null;
  mission: string | null;
  process: string | null;
  supplementaryDescription: string | null;
  status: "ACTIVE" | "INACTIVE";
  parent: { id: string; name: string } | null;
  organizationalLevel: { id: string; name: string; rank: number } | null;
  managerPosition: { id: string; title: string; positionCode?: string } | null;
  managerPositionId?: string | null;
  organizationalLevelId?: string | null;
  isSalesUnit?: boolean;
  resolvedManager?: {
    managerEmployee: { firstName: string | null; lastName: string | null } | null;
    ambiguous: boolean;
    status: string;
  };
};

type DepartmentsResponse = {
  success: true;
  data: {
    items: Department[];
    meta: { page: number; pageSize: number; total: number; totalPages: number };
  };
};

const fieldClass =
  "mt-2 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary placeholder:text-text-secondary";

function collectDescendantIds(
  departments: Department[],
  rootId: string,
): Set<string> {
  const childrenByParent = new Map<string, string[]>();
  for (const dept of departments) {
    const parentId = dept.parent?.id;
    if (!parentId) {
      continue;
    }
    const bucket = childrenByParent.get(parentId) ?? [];
    bucket.push(dept.id);
    childrenByParent.set(parentId, bucket);
  }

  const blocked = new Set<string>();
  const stack = [...(childrenByParent.get(rootId) ?? [])];
  while (stack.length > 0) {
    const id = stack.pop()!;
    blocked.add(id);
    stack.push(...(childrenByParent.get(id) ?? []));
  }
  return blocked;
}

export function DepartmentsSection({ companyId }: { companyId: string }) {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const {
    draft: searchDraft,
    setDraft: setSearchDraft,
    query: search,
  } = useDebouncedSearch({
    onQueryChange: () => setPage(1),
  });
  const [formError, setFormError] = useState("");

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [deactivateTarget, setDeactivateTarget] = useState<Department | null>(
    null,
  );
  const [hardDeleteTarget, setHardDeleteTarget] = useState<Department | null>(
    null,
  );

  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [mission, setMission] = useState("");
  const [process, setProcess] = useState("");
  const [supplementaryDescription, setSupplementaryDescription] = useState("");
  const [parentId, setParentId] = useState("");
  const [organizationalLevelId, setOrganizationalLevelId] = useState("");
  const [managerPositionId, setManagerPositionId] = useState("");
  const [isSalesUnit, setIsSalesUnit] = useState(false);
  const [quickPositionCreateOpen, setQuickPositionCreateOpen] = useState(false);
  const [linkPositionToDepartmentOnSave, setLinkPositionToDepartmentOnSave] =
    useState<string | null>(null);
  const [extraPositions, setExtraPositions] = useState<
    { id: string; title: string; positionCode: string }[]
  >([]);

  const listQuery = useQuery({
    queryKey: ["company", companyId, "departments", page, search],
    enabled: Boolean(companyId),
    queryFn: async () =>
      (
        await api.get<DepartmentsResponse>(
          `/companies/${encodeURIComponent(companyId)}/departments`,
          {
            params: {
              page,
              pageSize: 20,
              status: "ACTIVE",
              search: search || undefined,
              includeResolvedManager: true,
            },
          },
        )
      ).data,
  });

  const levelsQuery = useQuery({
    queryKey: ["company", companyId, "organizational-levels"],
    enabled: Boolean(companyId),
    queryFn: async () =>
      (
        await api.get<{
          success: true;
          data: { id: string; name: string }[];
        }>(`/companies/${encodeURIComponent(companyId)}/department-organizational-levels`)
      ).data.data,
  });

  type ManagerPickPosition = {
    id: string;
    title: string;
    positionCode: string;
  };

  const managerPickQueryKey = [
    "company",
    companyId,
    "positions",
    "manager-pick",
  ] as const;

  const positionsQuery = useQuery({
    queryKey: managerPickQueryKey,
    enabled: Boolean(companyId),
    queryFn: async () =>
      (
        await api.get<{
          success: true;
          data: ManagerPickPosition[];
        }>("/company/positions", {
          params: { page: 1, limit: 100, status: "ACTIVE" },
        })
      ).data.data,
  });

  const isFormOpen = isCreateOpen || editingDept !== null;

  useEffect(() => {
    if (!isFormOpen || !companyId) {
      return;
    }
    void queryClient.invalidateQueries({ queryKey: managerPickQueryKey });
  }, [isFormOpen, companyId, queryClient]);

  const invalidateDepartments = async () => {
    await queryClient.invalidateQueries({
      queryKey: ["company", companyId, "departments"],
    });
    await queryClient.invalidateQueries({
      queryKey: ["company", companyId, "setup-progress"],
    });
  };

  const resetForm = () => {
    setName("");
    setCode("");
    setDescription("");
    setMission("");
    setProcess("");
    setSupplementaryDescription("");
    setParentId("");
    setOrganizationalLevelId("");
    setManagerPositionId("");
    setIsSalesUnit(false);
    setLinkPositionToDepartmentOnSave(null);
    setExtraPositions([]);
    setFormError("");
  };

  const openCreate = () => {
    resetForm();
    setEditingDept(null);
    setIsCreateOpen(true);
  };

  const openEdit = (dept: Department) => {
    setFormError("");
    setIsCreateOpen(false);
    setEditingDept(dept);
    setName(dept.name);
    setCode(dept.code ?? "");
    setDescription(dept.description ?? "");
    setMission(dept.mission ?? "");
    setProcess(dept.process ?? "");
    setSupplementaryDescription(dept.supplementaryDescription ?? "");
    setParentId(dept.parent?.id ?? "");
    setOrganizationalLevelId(dept.organizationalLevel?.id ?? "");
    setManagerPositionId(dept.managerPosition?.id ?? dept.managerPositionId ?? "");
    setIsSalesUnit(Boolean(dept.isSalesUnit));
  };

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post<{
        success: true;
        data: { id: string };
      }>(`/companies/${encodeURIComponent(companyId)}/departments`, {
        name: name.trim(),
        code: code.trim() || null,
        description: description.trim() || null,
        mission: mission.trim() || null,
        process: process.trim() || null,
        supplementaryDescription: supplementaryDescription.trim() || null,
        parentId: parentId || null,
        organizationalLevelId: organizationalLevelId || null,
        managerPositionId: managerPositionId || null,
        status: "ACTIVE",
        isSalesUnit,
      });
      const newDepartmentId = res.data.data.id;
      if (
        linkPositionToDepartmentOnSave &&
        managerPositionId === linkPositionToDepartmentOnSave &&
        newDepartmentId
      ) {
        await api.patch(
          `/company/positions/${encodeURIComponent(linkPositionToDepartmentOnSave)}`,
          { departmentId: newDepartmentId },
        );
      }
    },
    onSuccess: async () => {
      toast.success("واحد سازمانی ایجاد شد.");
      setIsCreateOpen(false);
      setEditingDept(null);
      resetForm();
      await invalidateDepartments();
    },
    onError: (error) => {
      setFormError(getApiErrorMessage(error, "ایجاد واحد انجام نشد."));
    },
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!editingDept) {
        return;
      }
      await api.patch(
        `/companies/${encodeURIComponent(companyId)}/departments/${encodeURIComponent(editingDept.id)}`,
        {
          name: name.trim(),
          code: code.trim() || null,
          description: description.trim() || null,
          mission: mission.trim() || null,
          process: process.trim() || null,
          supplementaryDescription: supplementaryDescription.trim() || null,
          parentId: parentId || null,
          organizationalLevelId: organizationalLevelId || null,
          isSalesUnit,
        },
      );
      if (managerPositionId !== (editingDept.managerPosition?.id ?? "")) {
        if (
          managerPositionId &&
          !window.confirm("پست مدیر واحد تغییر می‌کند. ادامه می‌دهید؟")
        ) {
          return;
        }
        await api.put(
          `/companies/${encodeURIComponent(companyId)}/departments/${encodeURIComponent(editingDept.id)}/manager`,
          { managerPositionId: managerPositionId || null },
        );
      }
    },
    onSuccess: async () => {
      toast.success("واحد سازمانی به‌روزرسانی شد.");
      setIsCreateOpen(false);
      setEditingDept(null);
      resetForm();
      await invalidateDepartments();
    },
    onError: (error) => {
      setFormError(getApiErrorMessage(error, "ویرایش واحد انجام نشد."));
    },
  });

  const deactivateMutation = useMutation({
    mutationFn: async () => {
      if (!deactivateTarget) {
        return;
      }
      await api.post(
        `/companies/${encodeURIComponent(companyId)}/departments/${encodeURIComponent(deactivateTarget.id)}/deactivate`,
      );
    },
    onSuccess: async () => {
      toast.success("واحد سازمانی غیرفعال شد.");
      setDeactivateTarget(null);
      await invalidateDepartments();
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "غیرفعال کردن واحد انجام نشد."));
    },
  });

  const hardDeleteMutation = useMutation({
    mutationFn: async () => {
      if (!hardDeleteTarget) {
        return;
      }
      await api.delete(
        `/companies/${encodeURIComponent(companyId)}/departments/${encodeURIComponent(hardDeleteTarget.id)}`,
      );
    },
    onSuccess: async () => {
      toast.success("واحد و وابستگی‌های ساختاری مرتبط حذف شد.");
      setHardDeleteTarget(null);
      await invalidateDepartments();
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "حذف دائمی واحد انجام نشد."));
    },
  });

  const items = listQuery.data?.data.items ?? [];

  const salesUnitDepartmentId = useMemo(
    () => items.find((dept) => dept.isSalesUnit)?.id,
    [items],
  );
  const parentExcludeIds = useMemo(() => {
    if (!editingDept) {
      return undefined;
    }
    const blocked = collectDescendantIds(items, editingDept.id);
    blocked.add(editingDept.id);
    return blocked;
  }, [editingDept, items]);

  const selectedParentLabel =
    parentId && editingDept?.parent?.id === parentId
      ? editingDept.parent.name
      : parentId
        ? items.find((dept) => dept.id === parentId)?.name
        : undefined;

  const meta = listQuery.data?.data.meta;

  const isSaving = createMutation.isPending || updateMutation.isPending;

  const closeFormModal = () => {
    if (isSaving) {
      return;
    }
    setIsCreateOpen(false);
    setEditingDept(null);
    resetForm();
  };

  const submitForm = () => {
    if (!name.trim()) {
      return;
    }
    if (editingDept) {
      void updateMutation.mutate();
    } else {
      void createMutation.mutate();
    }
  };

  const positions = useMemo(() => {
    const base = positionsQuery.data ?? [];
    const seen = new Set(base.map((p) => p.id));
    const merged = [...base];
    for (const pos of extraPositions) {
      if (!seen.has(pos.id)) {
        merged.push(pos);
        seen.add(pos.id);
      }
    }
    return merged;
  }, [positionsQuery.data, extraPositions]);
  const levels = levelsQuery.data ?? [];

  const handleQuickPositionCreated = async (created: QuickCreatedPosition) => {
    const pickRow: ManagerPickPosition = {
      id: created.id,
      title: created.title,
      positionCode: created.positionCode,
    };
    queryClient.setQueryData<ManagerPickPosition[]>(managerPickQueryKey, (old) => {
      const base = old ?? [];
      if (base.some((p) => p.id === created.id)) {
        return base;
      }
      return [...base, pickRow];
    });
    setExtraPositions((prev) => {
      if (prev.some((p) => p.id === created.id)) {
        return prev;
      }
      return [...prev, pickRow];
    });
    setManagerPositionId(created.id);
    setLinkPositionToDepartmentOnSave(
      created.linkDepartmentOnUnitSave ? created.id : null,
    );
    setQuickPositionCreateOpen(false);
    await queryClient.invalidateQueries({ queryKey: managerPickQueryKey });
    toast.success("پست ایجاد شد و به‌عنوان پست مدیر انتخاب شد.");
  };

  function managerCell(dept: Department) {
    const name = formatManagerPerson(
      dept.resolvedManager?.managerEmployee ?? null,
    );
    if (name) return name;
    if (dept.resolvedManager?.ambiguous) {
      return departmentManagerStatusLabel.AMBIGUOUS;
    }
    return (
      departmentManagerStatusLabel[dept.resolvedManager?.status ?? ""] ??
      "—"
    );
  }

  return (
    <div className="space-y-4">
      <OrganizationalLevelsPanel companyId={companyId} />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <DebouncedSearchField
          value={searchDraft}
          onChange={setSearchDraft}
          placeholder="جستجو نام یا کد واحد…"
          aria-label="جستجو در واحدهای سازمانی"
        />
        <Button
          type="button"
          onClick={openCreate}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 self-end rounded-xl bg-primary px-4 text-sm font-semibold text-white sm:self-auto"
        >
          <Plus className="size-4 shrink-0" aria-hidden="true" />
          <span>واحد جدید</span>
        </Button>
      </div>

      {listQuery.isLoading ? (
        <div className="flex items-center gap-2 p-8 text-sm text-text-secondary">
          <LoaderCircle className="size-5 animate-spin" />
          در حال بارگذاری واحدها…
        </div>
      ) : listQuery.isError ? (
        <p className="text-sm text-danger" role="alert">
          {getApiErrorMessage(listQuery.error, "بارگذاری واحدها ناموفق بود.")}
        </p>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center">
          <p className="text-sm font-semibold text-text-primary">
            {search ? "واحدی با این جستجو پیدا نشد" : "هنوز واحدی ندارید"}
          </p>
          <p className="mt-2 text-xs leading-5 text-text-secondary">
            پس از ایجاد واحد، می‌توانید اهداف عملکرد و شایستگی‌های آن را در صفحه مدیریت عملکرد و شایستگی مدیریت کنید.
          </p>
          {!search ? (
            <Button
              type="button"
              onClick={openCreate}
              className="mt-4 inline-flex h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm text-white"
            >
              ایجاد اولین واحد
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="data-table-viewport rounded-2xl border border-border bg-surface">
          <table className={dataTableClassName}>
            <thead className="border-b border-border bg-background text-xs text-text-secondary">
              <tr>
                <th className={dataTableHeadCellClassName}>نام واحد</th>
                <th className={dataTableHeadCellClassName}>فروش</th>
                <th className={dataTableHeadCellClassName}>رده</th>
                <th className={dataTableHeadCellClassName}>والد</th>
                <th className={dataTableHeadCellClassName}>پست مدیر</th>
                <th className={dataTableHeadCellClassName}>مدیر فعلی</th>
                <th className={dataTableHeadCellClassName}>وضعیت</th>
                <th className={dataTableHeadCellClassName}>عملیات</th>
              </tr>
            </thead>
            <tbody>
              {items.map((dept) => (
                <tr key={dept.id} className="border-b border-border last:border-0">
                  <td
                    className={`${dataTableBodyCellClassName} font-medium text-text-primary`}
                  >
                    {dept.name}
                  </td>
                  <td className={`${dataTableBodyCellClassName} text-xs`}>
                    {dept.isSalesUnit ? (
                      <span className="rounded-full bg-primary-light/30 px-2 py-0.5 font-semibold text-primary">
                        واحد فروش
                      </span>
                    ) : (
                      <span className="text-text-secondary">—</span>
                    )}
                  </td>
                  <td className={`${dataTableBodyCellClassName} text-text-secondary`}>
                    {dept.organizationalLevel?.name ?? (
                      <span className="text-warning">بدون رده</span>
                    )}
                  </td>
                  <td className={`${dataTableBodyCellClassName} text-text-secondary`}>
                    {dept.parent?.name ?? "ریشه"}
                  </td>
                  <td className={`${dataTableBodyCellClassName} text-xs`}>
                    {dept.managerPosition?.title ?? (
                      <span className="text-warning">تعیین نشده</span>
                    )}
                  </td>
                  <td className={`${dataTableBodyCellClassName} text-xs`}>
                    {managerCell(dept)}
                  </td>
                  <td className={dataTableBodyCellClassName}>
                    {dept.status === "ACTIVE" ? "فعال" : "غیرفعال"}
                  </td>
                  <td className={`${dataTableBodyCellClassName} table-actions-cell`}>
                    <div className="table-actions inline-flex items-center justify-center gap-2 whitespace-nowrap">
                      <TableActionButton
                        icon={Pencil}
                        label="ویرایش واحد سازمانی"
                        tone="primary"
                        onClick={() => openEdit(dept)}
                      />
                      {dept.status === "ACTIVE" ? (
                        <TableActionButton
                          icon={Power}
                          label="غیرفعال‌سازی واحد سازمانی"
                          tone="warning"
                          onClick={() => setDeactivateTarget(dept)}
                        />
                      ) : null}
                      <TableActionButton
                        icon={Trash2}
                        label="حذف دائمی واحد سازمانی"
                        tone="danger"
                        onClick={() => setHardDeleteTarget(dept)}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {meta ? (
        <PaginationControls
          page={meta.page}
          totalPages={meta.totalPages}
          onPageChange={setPage}
        />
      ) : null}

      <Modal
        isOpen={isFormOpen}
        title={editingDept ? "ویرایش واحد سازمانی" : "واحد سازمانی جدید"}
        size="lg"
        description={
          editingDept
            ? "نام و واحد والد را می‌توانید تغییر دهید. کد سیستمی پس از ایجاد ثابت می‌ماند."
            : "نام واحد را وارد کنید. کد یکتا به‌صورت خودکار تولید می‌شود."
        }
        onClose={closeFormModal}
        closeDisabled={isSaving}
        footer={
          <>
            <Button
              type="button"
              onClick={closeFormModal}
              disabled={isSaving}
              className="h-10 rounded-xl border border-border px-4 text-sm"
            >
              انصراف
            </Button>
            <Button
              type="button"
              disabled={isSaving || !name.trim()}
              onClick={submitForm}
              className="h-10 rounded-xl bg-primary px-4 text-sm text-white"
            >
              {isSaving ? "در حال ذخیره…" : "ذخیره"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <label className="block text-sm font-medium text-text-primary">
            نام واحد
            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              className={fieldClass}
              placeholder="مثلاً منابع انسانی"
              autoFocus
              required
            />
          </label>
          <label className="block text-sm font-medium text-text-primary">
            واحد والد (اختیاری)
            <SearchableDepartmentParentSelect
              companyId={companyId}
              value={parentId}
              onChange={setParentId}
              excludeIds={parentExcludeIds}
              selectedLabel={selectedParentLabel}
              className={fieldClass}
            />
          </label>
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-background p-3 text-sm">
            <input
              type="checkbox"
              checked={isSalesUnit}
              onChange={(event) => setIsSalesUnit(event.target.checked)}
              className="mt-1 size-4 rounded border-border"
            />
            <span>
              <span className="font-semibold text-text-primary">واحد فروش سازمان</span>
              <span className="mt-1 block text-xs leading-5 text-text-secondary">
          
                {salesUnitDepartmentId &&
                salesUnitDepartmentId !== editingDept?.id &&
                isSalesUnit ? (
                  <span className="mt-1 block text-warning">
                    با ذخیره، واحد فروش قبلی از این نقش خارج می‌شود.
                  </span>
                ) : null}
              </span>
            </span>
          </label>
          <label className="block text-sm font-medium text-text-primary">
            رده سازمانی
            <Select
              value={organizationalLevelId}
              onChange={(event) => setOrganizationalLevelId(event.target.value)}
              className={fieldClass}
            >
              <option value="">بدون رده</option>
              {levels.map((level) => (
                <option key={level.id} value={level.id}>
                  {level.name}
                </option>
              ))}
            </Select>
          </label>
          <label className="block text-sm font-medium text-text-primary">
            پست مدیر واحد
            <Select
              value={managerPositionId}
              onChange={(event) => {
                const value = event.target.value;
                if (value === MANAGER_POSITION_QUICK_CREATE) {
                  setQuickPositionCreateOpen(true);
                  return;
                }
                setManagerPositionId(value);
                setLinkPositionToDepartmentOnSave(null);
              }}
              className={fieldClass}
              disabled={positionsQuery.isLoading && positions.length === 0}
            >
              <option value="">
                {positionsQuery.isLoading && positions.length === 0
                  ? "در حال بارگذاری پست‌ها…"
                  : "بدون پست مدیر"}
              </option>
              <option value={MANAGER_POSITION_QUICK_CREATE}>
                + ایجاد پست جدید…
              </option>
              {positions.map((pos) => (
                <option key={pos.id} value={pos.id}>
                  {pos.title}
                </option>
              ))}
            </Select>
          </label>
          <p className="text-xs text-text-secondary">
            برای همین واحد از «+ ایجاد پست جدید…» استفاده کنید؛ پس از ذخیره، پست
            خودکار در فهرست انتخاب می‌شود. پست‌هایی که از صفحهٔ پست‌ها ساخته
            می‌شوند پس از باز کردن این فرم در فهرست ظاهر می‌شوند (حداکثر ۱۰۰ پست
            فعال). مدیر فعلی واحد از کارمند اشغال‌کنندهٔ پست مدیر محاسبه می‌شود.
          </p>
          <label className="block text-sm font-medium text-text-primary">
            شرح واحد
            <Textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className={`${fieldClass} h-auto min-h-24 resize-y py-2.5 leading-6`}
              placeholder="شرح کوتاه نقش و حیطهٔ فعالیت واحد"
              maxLength={5000}
              rows={3}
            />
          </label>
          
          <label className="block text-sm font-medium text-text-primary">
            هدف / ماموریت واحد
            <Textarea
              value={mission}
              onChange={(event) => setMission(event.target.value)}
              className={`${fieldClass} h-auto min-h-24 resize-y py-2.5 leading-6`}
              placeholder="هدف و ماموریت واحد از نگاه سازمان"
              maxLength={10000}
              rows={3}
            />
          </label>
          <label className="block text-sm font-medium text-text-primary">
            فرایند
            <Textarea
              value={process}
              onChange={(event) => setProcess(event.target.value)}
              className={`${fieldClass} h-auto min-h-24 resize-y py-2.5 leading-6`}
              placeholder="فرایندهای واحد"
              maxLength={10000}
              rows={3}
            />
          </label>
          <label className="block text-sm font-medium text-text-primary">
            توضیحات تکمیلی
            <Textarea
              value={supplementaryDescription}
              onChange={(event) => setSupplementaryDescription(event.target.value)}
              className={`${fieldClass} h-auto min-h-24 resize-y py-2.5 leading-6`}
              placeholder="توضیحات تکمیلی واحد"
              maxLength={10000}
              rows={3}
            />
          </label>
          {formError ? (
            <p className="text-sm text-danger" role="alert">
              {formError}
            </p>
          ) : null}
        </div>
      </Modal>

      <QuickCreateManagerPositionModal
        isOpen={quickPositionCreateOpen}
        structuralDepartmentId={editingDept?.id ?? null}
        unitNotCreatedYet={isCreateOpen && !editingDept}
        onClose={() => setQuickPositionCreateOpen(false)}
        onCreated={(position) => void handleQuickPositionCreated(position)}
      />

      <Modal
        isOpen={deactivateTarget !== null}
        title="غیرفعال کردن واحد سازمانی"
        description="واحد از فهرست فعال خارج می‌شود اما در سیستم باقی می‌ماند (برای تاریخچه و گزارش)."
        onClose={() => !deactivateMutation.isPending && setDeactivateTarget(null)}
        closeDisabled={deactivateMutation.isPending}
        footer={
          <>
            <Button
              type="button"
              onClick={() => setDeactivateTarget(null)}
              disabled={deactivateMutation.isPending}
              className="h-10 rounded-xl border border-border px-4 text-sm"
            >
              انصراف
            </Button>
            <Button
              type="button"
              disabled={deactivateMutation.isPending}
              onClick={() => void deactivateMutation.mutate()}
              className="h-10 rounded-xl bg-primary px-4 text-sm text-white"
            >
              {deactivateMutation.isPending ? "در حال ثبت…" : "تأیید غیرفعال"}
            </Button>
          </>
        }
      >
        {deactivateTarget ? (
          <div className="space-y-2 text-sm text-text-secondary">
            <p>
              واحد «
              <span className="font-medium text-text-primary">
                {deactivateTarget.name}
              </span>
              » غیرفعال شود؟
            </p>
            <p>
              پست‌های بدون انتساب کارمند در همین واحد هم غیرفعال می‌شوند.
              زیرمجموعهٔ فعال یا پست با انتساب کارمند مانع است.
            </p>
          </div>
        ) : null}
      </Modal>

      <Modal
        isOpen={hardDeleteTarget !== null}
        title="حذف دائمی واحد سازمانی"
        description="این عملیات قابل بازگشت نیست."
        onClose={() => !hardDeleteMutation.isPending && setHardDeleteTarget(null)}
        closeDisabled={hardDeleteMutation.isPending}
        footer={
          <>
            <Button
              type="button"
              onClick={() => setHardDeleteTarget(null)}
              disabled={hardDeleteMutation.isPending}
              className="h-10 rounded-xl border border-border px-4 text-sm"
            >
              انصراف
            </Button>
            <Button
              type="button"
              disabled={hardDeleteMutation.isPending}
              onClick={() => void hardDeleteMutation.mutate()}
              className="h-10 rounded-xl bg-danger px-4 text-sm text-white"
            >
              {hardDeleteMutation.isPending ? "در حال حذف…" : "حذف دائمی"}
            </Button>
          </>
        }
      >
        {hardDeleteTarget ? (
          <p className="text-sm leading-6 text-text-secondary">
            واحد «
            <span className="font-medium text-text-primary">
              {hardDeleteTarget.name}
            </span>
            » و زیرواحدها و پست‌های بدون انتساب کارمند همراه با تنظیمات
            ساختاری مرتبط (پست–شغل، شایستگی، …) از پایگاه‌داده حذف می‌شوند.
            اگر انتساب کارمند وجود داشته باشد حذف رد می‌شود.
          </p>
        ) : null}
      </Modal>
    </div>
  );
}