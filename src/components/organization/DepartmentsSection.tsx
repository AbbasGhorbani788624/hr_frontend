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
import { SearchableListSelect } from "../ui/SearchableListSelect";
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
import {
  DEPARTMENT_SALES_UNIT_TYPE,
  DEPARTMENT_UNIT_ROLE_OPTIONS,
  DEPARTMENT_UNIT_TYPE_FILTER_OPTIONS,
  departmentMatchesUnitTypeFilter,
  formatDepartmentUnitTypeLabel,
  type DepartmentUnitRole,
  type DepartmentUnitType,
} from "./departmentUnitRole";
import { fetchDraftContent, createDraftDepartment, updateDraftDepartment, deleteDraftDepartment } from "../../lib/orgStructureVersionDraftApi";
import {
  mapSnapshotDepartmentsToLiveList,
  mapSnapshotOrgLevelsToLive,
} from "../../lib/structureDraftMappers";
import { StructureEmptyState } from "../structure/StructureEmptyState";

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
  unitRole?: DepartmentUnitRole | null;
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
  "mt-2 h-10 w-full rounded-xl border border-border bg-input px-3 text-sm text-text-primary placeholder:text-text-secondary";

const filterSelectClass =
  "h-10 w-full min-w-0 rounded-xl border border-border bg-input px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";

type DepartmentStatusFilter = "" | "ACTIVE" | "INACTIVE";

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

type DepartmentsSectionProps = {
  companyId: string;
  /** در گام واحدهای ساختار سازمانی: پست مدیر به واحد وصل نمی‌شود. */
  assignManagerPosition?: boolean;
  /** پیش‌نویس نسخه — همان UI، فقط APIی Snapshot */
  draftVersionId?: string;
  /** نسخهٔ طراحی از صفر (BLANK) — بدون کپی رده/دسته/سطح از ساختار عملیاتی. */
  draftFromBlank?: boolean;
  onDraftMutated?: () => Promise<void>;
  structureWorkspaceContext?: "live" | "version-draft";
};

export function DepartmentsSection({
  companyId,
  assignManagerPosition = true,
  draftVersionId,
  draftFromBlank = false,
  onDraftMutated,
  structureWorkspaceContext = "live",
}: DepartmentsSectionProps) {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const {
    draft: searchDraft,
    setDraft: setSearchDraft,
    query: search,
    clear: clearSearch,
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
  const [unitRole, setUnitRole] = useState<DepartmentUnitRole | "">("");
  const [quickPositionCreateOpen, setQuickPositionCreateOpen] = useState(false);
  const [linkPositionToDepartmentOnSave, setLinkPositionToDepartmentOnSave] =
    useState<string | null>(null);
  const [extraPositions, setExtraPositions] = useState<
    { id: string; title: string; positionCode: string }[]
  >([]);

  const [statusFilter, setStatusFilter] = useState<DepartmentStatusFilter>("");
  const [levelFilterId, setLevelFilterId] = useState("");
  const [unitTypeFilter, setUnitTypeFilter] = useState<DepartmentUnitType | "">(
    "",
  );
  const [parentFilterId, setParentFilterId] = useState("");
  const [rootOnlyFilter, setRootOnlyFilter] = useState(false);
  const [parentFilterLabel, setParentFilterLabel] = useState(""); // reserved for parent picker label

  const draftContentQuery = useQuery({
    queryKey: ["company", companyId, "org-structure-draft-content", draftVersionId],
    enabled: Boolean(companyId && draftVersionId),
    queryFn: () => fetchDraftContent(companyId, draftVersionId!),
  });

  const draftParentDepartmentOptions = useMemo(() => {
    if (!draftVersionId || !draftContentQuery.data) {
      return undefined;
    }
    return draftContentQuery.data.departments.map((row) => ({
      id: row.entityId,
      name: row.name,
    }));
  }, [draftVersionId, draftContentQuery.data]);

  const listQuery = useQuery({
    queryKey: [
      "company",
      companyId,
      "departments",
      draftVersionId ?? "live",
      page,
      search,
      statusFilter,
      levelFilterId,
      unitTypeFilter,
      parentFilterId,
      rootOnlyFilter,
    ],
    enabled: Boolean(companyId) && (!draftVersionId || Boolean(draftContentQuery.data)),
    queryFn: async () => {
      if (draftVersionId && draftContentQuery.data) {
        const pageSize = 20;
        let items = mapSnapshotDepartmentsToLiveList(draftContentQuery.data);
        if (search) {
          const q = search.toLowerCase();
          items = items.filter(
            (row) =>
              row.name.toLowerCase().includes(q) ||
              (row.code ?? "").toLowerCase().includes(q),
          );
        }
        if (statusFilter) {
          items = items.filter((row) => row.status === statusFilter);
        }
        if (levelFilterId) {
          items = items.filter((row) => row.organizationalLevelId === levelFilterId);
        }
        if (unitTypeFilter) {
          items = items.filter((row) =>
            departmentMatchesUnitTypeFilter(row, unitTypeFilter),
          );
        }
        if (rootOnlyFilter) {
          items = items.filter((row) => !row.parent);
        } else if (parentFilterId) {
          items = items.filter((row) => row.parent?.id === parentFilterId);
        }
        const total = items.length;
        const totalPages = Math.max(1, Math.ceil(total / pageSize));
        const slice = items.slice((page - 1) * pageSize, page * pageSize);
        return {
          success: true as const,
          data: {
            items: slice,
            meta: { page, pageSize, total, totalPages },
          },
        };
      }
      return (
        await api.get<DepartmentsResponse>(
          `/companies/${encodeURIComponent(companyId)}/departments`,
          {
            params: {
              page,
              pageSize: 20,
              search: search || undefined,
              includeResolvedManager: assignManagerPosition,
              ...(statusFilter ? { status: statusFilter } : {}),
              ...(unitTypeFilter === DEPARTMENT_SALES_UNIT_TYPE
                ? { isSalesUnit: true }
                : {}),
              ...(unitTypeFilter &&
              unitTypeFilter !== DEPARTMENT_SALES_UNIT_TYPE
                ? { unitRole: unitTypeFilter }
                : {}),
              ...(levelFilterId ? { organizationalLevelId: levelFilterId } : {}),
              ...(rootOnlyFilter ? { rootOnly: true } : {}),
              ...(!rootOnlyFilter && parentFilterId
                ? { parentId: parentFilterId }
                : {}),
            },
          },
        )
      ).data;
    },
  });

  const levelsQuery = useQuery({
    queryKey: ["company", companyId, "organizational-levels", draftVersionId ?? "live"],
    enabled: Boolean(companyId) && (!draftVersionId || Boolean(draftContentQuery.data)),
    queryFn: async () => {
      if (draftVersionId && draftContentQuery.data) {
        return mapSnapshotOrgLevelsToLive(draftContentQuery.data);
      }
      return (
        await api.get<{
          success: true;
          data: { id: string; name: string; rank: number }[];
        }>(`/companies/${encodeURIComponent(companyId)}/department-organizational-levels`)
      ).data.data;
    },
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
    enabled: Boolean(companyId) && assignManagerPosition,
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
    if (!assignManagerPosition || !isFormOpen || !companyId) {
      return;
    }
    void queryClient.invalidateQueries({ queryKey: managerPickQueryKey });
  }, [assignManagerPosition, isFormOpen, companyId, queryClient]);

  const invalidateDepartments = async () => {
    if (draftVersionId) {
      await queryClient.invalidateQueries({
        queryKey: ["company", companyId, "org-structure-draft-content", draftVersionId],
      });
      await onDraftMutated?.();
    } else {
      await queryClient.invalidateQueries({
        queryKey: ["company", companyId, "departments"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["company", companyId, "setup-progress"],
      });
    }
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
    setUnitRole("");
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
    setUnitRole(dept.unitRole ?? "");
  };

  const createMutation = useMutation({
    mutationFn: async () => {
      if (draftVersionId) {
        await createDraftDepartment(companyId, draftVersionId, {
          name: name.trim(),
          code: code.trim() || null,
          description: description.trim() || null,
          mission: mission.trim() || null,
          process: process.trim() || null,
          supplementaryDescription: supplementaryDescription.trim() || null,
          parentEntityId: parentId || null,
          organizationalLevelEntityId: organizationalLevelId || null,
          managerPositionEntityId: null,
          status: "ACTIVE",
          isSalesUnit,
          unitRole: unitRole || null,
        });
        return;
      }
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
        managerPositionId: assignManagerPosition
          ? managerPositionId || null
          : null,
        status: "ACTIVE",
        isSalesUnit,
        unitRole: unitRole || null,
      });
      const newDepartmentId = res.data.data.id;
      if (
        assignManagerPosition &&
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
      if (draftVersionId) {
        await updateDraftDepartment(companyId, draftVersionId, editingDept.id, {
          name: name.trim(),
          code: code.trim() || null,
          description: description.trim() || null,
          mission: mission.trim() || null,
          process: process.trim() || null,
          supplementaryDescription: supplementaryDescription.trim() || null,
          parentEntityId: parentId || null,
          organizationalLevelEntityId: organizationalLevelId || null,
          isSalesUnit,
          unitRole: unitRole || null,
        });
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
          unitRole: unitRole || null,
        },
      );
      if (
        assignManagerPosition &&
        managerPositionId !== (editingDept.managerPosition?.id ?? "")
      ) {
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
      if (draftVersionId) {
        await updateDraftDepartment(companyId, draftVersionId, deactivateTarget.id, {
          status: "INACTIVE",
        });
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
      if (draftVersionId) {
        await deleteDraftDepartment(companyId, draftVersionId, hardDeleteTarget.id);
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

  const hasListFilters =
    Boolean(search.trim()) ||
    Boolean(statusFilter) ||
    Boolean(levelFilterId) ||
    Boolean(unitTypeFilter) ||
    Boolean(parentFilterId) ||
    rootOnlyFilter;

  const clearListFilters = () => {
    clearSearch();
    setStatusFilter("");
    setLevelFilterId("");
    setUnitTypeFilter("");
    setParentFilterId("");
    setParentFilterLabel("");
    setRootOnlyFilter(false);
    setPage(1);
  };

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
  const levelOptions = useMemo(
    () =>
      levels.map((level) => ({
        id: level.id,
        label: level.name,
      })),
    [levels],
  );
  const levelFilterLabel = useMemo(
    () => levels.find((level) => level.id === levelFilterId)?.name,
    [levels, levelFilterId],
  );
  const organizationalLevelLabel = useMemo(
    () => levels.find((level) => level.id === organizationalLevelId)?.name,
    [levels, organizationalLevelId],
  );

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

  const isDraftWorkspace = structureWorkspaceContext === "version-draft";
  const showGuidedEmpty =
    isDraftWorkspace && items.length === 0 && !hasListFilters && !listQuery.isLoading;

  return (
    <div className="space-y-4">
      <OrganizationalLevelsPanel
        companyId={companyId}
        draftVersionId={draftVersionId}
        draftFromBlank={draftFromBlank}
        onDraftMutated={onDraftMutated}
      />
      <div className="space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-sm">
        {!showGuidedEmpty ? (
          <>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <DebouncedSearchField
            value={searchDraft}
            onChange={setSearchDraft}
            placeholder="جستجو نام"
            aria-label="جستجو در واحدهای سازمانی"
            wrapperClassName="min-w-0 flex-1 sm:max-w-md"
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
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          <label className="block text-xs font-semibold text-text-secondary">
            وضعیت
            <Select
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value as DepartmentStatusFilter);
                setPage(1);
              }}
              className={`${filterSelectClass} mt-1`}
              aria-label="فیلتر وضعیت واحد"
            >
              <option value="">همه</option>
              <option value="ACTIVE">فعال</option>
              <option value="INACTIVE">غیرفعال</option>
            </Select>
          </label>
          <label className="block text-xs font-semibold text-text-secondary">
            رده سازمانی
            <div className="mt-1">
              <SearchableListSelect
                options={levelOptions}
                value={levelFilterId}
                selectedLabel={levelFilterLabel}
                emptyLabel="همه"
                searchPlaceholder="جستجو نام رده…"
                className={filterSelectClass}
                onChange={(id) => {
                  setLevelFilterId(id);
                  setPage(1);
                }}
              />
            </div>
          </label>
          <label className="block text-xs font-semibold text-text-secondary">
            نوع واحد
            <Select
              value={unitTypeFilter}
              onChange={(event) => {
                setUnitTypeFilter(
                  event.target.value as DepartmentUnitType | "",
                );
                setPage(1);
              }}
              className={`${filterSelectClass} mt-1`}
              aria-label="فیلتر نوع واحد"
            >
              <option value="">همه</option>
              {DEPARTMENT_UNIT_TYPE_FILTER_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </label>
          <label className="block text-xs font-semibold text-text-secondary sm:col-span-2 lg:col-span-1">
            والد (زیرمجموعه)
            <div className="mt-1">
              <SearchableDepartmentParentSelect
                companyId={companyId}
                value={parentFilterId}
                onChange={(id) => {
                  setParentFilterId(id);
                  setRootOnlyFilter(false);
                  setPage(1);
                }}
                selectedLabel={parentFilterLabel || undefined}
                disabled={rootOnlyFilter}
                className={filterSelectClass}
                draftDepartmentOptions={draftParentDepartmentOptions}
              />
            </div>
          </label>
          <label className="flex cursor-pointer items-end gap-2 pb-2 text-sm text-text-primary">
            <input
              type="checkbox"
              checked={rootOnlyFilter}
              onChange={(event) => {
                const checked = event.target.checked;
                setRootOnlyFilter(checked);
                if (checked) {
                  setParentFilterId("");
                  setParentFilterLabel("");
                }
                setPage(1);
              }}
              className="size-4 rounded border-border"
            />
            فقط واحدهای ریشه
          </label>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
          {meta ? (
            <span>
              {toFarsiNumber(String(items.length))} از{" "}
              {toFarsiNumber(String(meta.total))} واحد
            </span>
          ) : null}
          {hasListFilters ? (
            <Button
              type="button"
              onClick={clearListFilters}
              className="h-8 rounded-lg border border-border bg-input px-3 text-xs font-semibold text-text-secondary hover:bg-surface"
            >
              پاک کردن فیلترها
            </Button>
          ) : null}
        </div>
          </>
        ) : (
          <StructureEmptyState
            title="ساختار سازمانی خود را شروع کنید"
            description="ابتدا واحدهای سازمانی شرکت را تعریف کنید. سپس می‌توانید مشاغل و پست‌های سازمانی را در مراحل بعدی تکمیل کنید."
            primaryAction={{
              label: "ایجاد اولین واحد سازمانی",
              onClick: openCreate,
            }}
          />
        )}
      </div>

      {showGuidedEmpty ? null : listQuery.isLoading ? (
        <div className="flex items-center gap-2 p-8 text-sm text-text-secondary">
          <LoaderCircle className="size-5 animate-spin" />
          در حال بارگذاری واحدها…
        </div>
      ) : listQuery.isError ? (
        <p className="text-sm text-danger" role="alert">
          {getApiErrorMessage(listQuery.error, "بارگذاری واحدها ناموفق بود.")}
        </p>
      ) : items.length === 0 ? (
        <StructureEmptyState
          title={
            hasListFilters
              ? "واحدی با این جستجو پیدا نشد"
              : isDraftWorkspace
                ? "هنوز واحدی در پیش‌نویس ثبت نشده"
                : "هنوز واحدی ندارید"
          }
          description={
            hasListFilters
              ? "عبارت جستجو را تغییر دهید یا فیلترها را پاک کنید."
              : isDraftWorkspace
                ? "برای ادامه طراحی نسخه، حداقل یک واحد سازمانی تعریف کنید."
                : "پس از ایجاد واحد، می‌توانید اهداف عملکرد و شایستگی‌های آن را در بخش‌های مرتبط مدیریت کنید."
          }
          primaryAction={
            !hasListFilters
              ? {
                  label: isDraftWorkspace ? "ایجاد اولین واحد سازمانی" : "ایجاد اولین واحد",
                  onClick: openCreate,
                }
              : undefined
          }
          secondaryAction={
            hasListFilters ? (
              <Button
                type="button"
                onClick={clearListFilters}
                className="inline-flex h-10 items-center justify-center rounded-xl border border-border bg-input px-4 text-sm font-semibold text-text-primary"
              >
                پاک کردن فیلترها
              </Button>
            ) : null
          }
        />
      ) : (
        <div className="data-table-viewport rounded-2xl border border-border bg-surface">
          <table className={dataTableClassName}>
            <thead className="border-b border-border bg-table-header text-xs text-text-secondary">
              <tr>
                <th className={dataTableHeadCellClassName}>کد</th>
                <th className={dataTableHeadCellClassName}>نام واحد</th>
                <th className={dataTableHeadCellClassName}>نوع واحد</th>
                <th className={dataTableHeadCellClassName}>رده</th>
                <th className={dataTableHeadCellClassName}>والد</th>
                {assignManagerPosition ? (
                  <>
                    <th className={dataTableHeadCellClassName}>پست مدیر</th>
                    <th className={dataTableHeadCellClassName}>مدیر فعلی</th>
                  </>
                ) : null}
                <th className={dataTableHeadCellClassName}>وضعیت</th>
                <th className={dataTableHeadCellClassName}>عملیات</th>
              </tr>
            </thead>
            <tbody>
              {items.map((dept) => {
                const unitTypeLabel = formatDepartmentUnitTypeLabel(dept);
                return (
                <tr key={dept.id} className="border-b border-border last:border-0">
                  <td className={dataTableBodyCellClassName}>
                    <span
                      dir="ltr"
                      className="block truncate font-mono text-xs text-text-secondary"
                      title={dept.code ?? ""}
                    >
                      {dept.code ?? "—"}
                    </span>
                  </td>
                  <td
                    className={`${dataTableBodyCellClassName} font-medium text-text-primary`}
                  >
                    {dept.name}
                  </td>
                  <td className={`${dataTableBodyCellClassName} text-xs`}>
                    {unitTypeLabel ? (
                      <span className="rounded-full bg-surface-selected px-2 py-0.5 font-semibold text-primary">
                        {unitTypeLabel}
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
                  {assignManagerPosition ? (
                    <>
                      <td className={`${dataTableBodyCellClassName} text-xs`}>
                        {dept.managerPosition?.title ?? (
                          <span className="text-warning">تعیین نشده</span>
                        )}
                      </td>
                      <td className={`${dataTableBodyCellClassName} text-xs`}>
                        {managerCell(dept)}
                      </td>
                    </>
                  ) : null}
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
              );
              })}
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
              draftDepartmentOptions={draftParentDepartmentOptions}
            />
          </label>
          <fieldset className="space-y-2 rounded-xl border border-border bg-input p-3">
            <legend className="px-1 text-sm font-medium text-text-primary">
              نوع واحد
            </legend>
            <p className="text-xs leading-5 text-text-secondary">
  همه گزینه‌ها اختیاری‌اند. از میان «واحد عملیاتی»، «نماینده مشتری»، «واحد پشتیبانی» و
  «مرکز درآمد» فقط یکی را می‌توانید انتخاب کنید.
</p>
            <label className="flex cursor-pointer items-start gap-3 text-sm">
              <input
                type="checkbox"
                checked={isSalesUnit}
                onChange={(event) => setIsSalesUnit(event.target.checked)}
                className="mt-0.5 size-4 rounded border-border"
              />
              <span>
                <span className="font-medium text-text-primary">نماینده مشتری</span>
                {salesUnitDepartmentId &&
                salesUnitDepartmentId !== editingDept?.id &&
                isSalesUnit ? (
                  <span className="mt-1 block text-xs leading-5 text-warning">
                    با ذخیره، واحد فروش قبلی از این نقش خارج می‌شود.
                  </span>
                ) : null}
              </span>
            </label>
            {DEPARTMENT_UNIT_ROLE_OPTIONS.map((option) => (
              <label
                key={option.value}
                className="flex cursor-pointer items-start gap-3 text-sm"
              >
                <input
                  type="checkbox"
                  checked={unitRole === option.value}
                  onChange={(event) => {
                    if (event.target.checked) {
                      setUnitRole(option.value);
                      return;
                    }
                    if (unitRole === option.value) {
                      setUnitRole("");
                    }
                  }}
                  className="mt-0.5 size-4 rounded border-border"
                />
                <span className="font-medium text-text-primary">{option.label}</span>
              </label>
            ))}
          </fieldset>
          <label className="block text-sm font-medium text-text-primary">
            رده سازمانی
            <SearchableListSelect
              options={levelOptions}
              value={organizationalLevelId}
              selectedLabel={organizationalLevelLabel}
              emptyLabel="بدون رده"
              searchPlaceholder="جستجو نام رده…"
              className={`${fieldClass} mt-2`}
              onChange={(id) => setOrganizationalLevelId(id)}
            />
          </label>
          {assignManagerPosition ? (
            <>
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
                برای همین واحد از «+ ایجاد پست جدید…» استفاده کنید؛ پس از ذخیره،
                پست خودکار در فهرست انتخاب می‌شود. پست‌هایی که از صفحهٔ پست‌ها
                ساخته می‌شوند پس از باز کردن این فرم در فهرست ظاهر می‌شوند (حداکثر
                ۱۰۰ پست فعال). مدیر فعلی واحد از کارمند اشغال‌کنندهٔ پست مدیر
                محاسبه می‌شود.
              </p>
            </>
          ) : (
            <></>
          )}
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

      {assignManagerPosition ? (
        <QuickCreateManagerPositionModal
          isOpen={quickPositionCreateOpen}
          structuralDepartmentId={editingDept?.id ?? null}
          unitNotCreatedYet={isCreateOpen && !editingDept}
          onClose={() => setQuickPositionCreateOpen(false)}
          onCreated={(position) => void handleQuickPositionCreated(position)}
        />
      ) : null}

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