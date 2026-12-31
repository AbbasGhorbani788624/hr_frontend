import { Select } from "../ui/Select";
import { Fragment, useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ListChecks,
  LoaderCircle,
  Pencil,
  Plus,
  Power,
  Trash2,
} from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { CompetencyRequirementsPanel } from "../competency-requirements/CompetencyRequirementsPanel";
import { Button } from "../ui/Button";
import { StructureEmptyState } from "../structure/StructureEmptyState";
import { PaginationControls } from "../ui/PaginationControls";
import { TableActionButton } from "../ui/TableActionButton";
import {
  dataTableBodyCellClassName,
  dataTableClassName,
  dataTableHeadCellClassName,
  tableActionsClassName,
} from "../ui/tableStyles";
import { Modal } from "../ui/Modal";
import { PositionForm } from "./PositionForm";
import { SearchableDepartmentParentSelect } from "../organization/SearchableDepartmentParentSelect";
import { excludedParentPositionIds } from "./positionHierarchyUtils";
import {
  DebouncedSearchField,
  useDebouncedSearch,
} from "../../hooks/useDebouncedSearch";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import type {
  PositionPayload,
  PositionStatus,
  PositionType,
  PositionRecord,
} from "./positionSchema";
import {
  createDraftPosition,
  deleteDraftPosition,
  fetchDraftContent,
  replaceDraftPositionRelations,
  updateDraftPosition,
} from "../../lib/orgStructureVersionDraftApi";
import { mapSnapshotPositionsToLiveRecords } from "../../lib/structureDraftMappers";
import type { OrgStructureVersionContent } from "../../lib/orgStructureVersionTypes";

type PositionsResponse = {
  success: true;
  data: PositionRecord[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
};

type StatusFilter = "" | PositionStatus;

const pageSize = 10;

const filterSelectClass =
  "h-10 w-full min-w-0 rounded-xl border border-border bg-input px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";

const positionTypeLabels: Record<PositionType, string> = {
  MANAGERIAL: "مدیریتی",
  SUPERVISORY: "سرپرستی",
  EXPERT: "تخصصی",
  OPERATIONAL: "عملیاتی",
  ADMINISTRATIVE: "اداری",
  SUPPORT: "پشتیبانی",
  TRAINEE: "کارآموزی",
};

function isStatusFilter(value: string): value is StatusFilter {
  return value === "" || value === "ACTIVE" || value === "INACTIVE";
}

function toDraftPositionBody(payload: PositionPayload) {
  const isManagerial = payload.isManagerial || payload.positionType === "MANAGERIAL";
  return {
    title: payload.title,
    purpose: payload.purpose,
    description: payload.description,
    positionType: payload.positionType,
    managementLevel: payload.managementLevel,
    capacity: payload.capacity,
    isManagerial,
    status: payload.status,
    departmentEntityId: payload.departmentId ?? null,
  };
}

async function syncDraftPositionParent(
  companyId: string,
  draftVersionId: string,
  content: OrgStructureVersionContent,
  childPositionId: string,
  parentPositionId: string | null | undefined,
) {
  if (parentPositionId === undefined) {
    return;
  }
  const today = new Date().toISOString().slice(0, 10);
  let relations = content.positionRelations.filter(
    (row) =>
      !(
        row.childPositionEntityId === childPositionId &&
        row.status === "ACTIVE" &&
        !row.endDate
      ),
  );
  if (parentPositionId) {
    const parent = content.positions.find((row) => row.entityId === parentPositionId);
    const child = content.positions.find((row) => row.entityId === childPositionId);
    relations = [
      ...relations,
      {
        entityId: crypto.randomUUID(),
        childPositionEntityId: childPositionId,
        parentPositionEntityId: parentPositionId,
        parentPositionTitle: parent?.title ?? "—",
        childPositionTitle: child?.title ?? "—",
        status: "ACTIVE" as const,
        startDate: today,
        endDate: null,
      },
    ];
  }
  await replaceDraftPositionRelations(companyId, draftVersionId, relations);
}

export function PositionsManagementSection({
  companyId,
  showLegacyCompetencyTools = true,
  showDepartmentField = false,
  showHierarchyField = false,
  draftVersionId,
  onDraftMutated,
  structureWorkspaceContext = "live",
}: {
  companyId: string;
  showLegacyCompetencyTools?: boolean;
  showDepartmentField?: boolean;
  showHierarchyField?: boolean;
  draftVersionId?: string;
  onDraftMutated?: () => Promise<void>;
  structureWorkspaceContext?: "live" | "version-draft";
}) {
  const isDraftWorkspace = structureWorkspaceContext === "version-draft";
  const queryClient = useQueryClient();

  const draftContentQuery = useQuery({
    queryKey: ["company", companyId, "org-structure-draft-content", draftVersionId],
    enabled: Boolean(companyId && draftVersionId),
    queryFn: () => fetchDraftContent(companyId, draftVersionId!),
  });

  const positionOptionsQuery = useQuery({
    queryKey: ["company", "positions", "parent-options", draftVersionId ?? "live"],
    enabled: showHierarchyField && (!draftVersionId || Boolean(draftContentQuery.data)),
    queryFn: async () => {
      if (draftVersionId && draftContentQuery.data) {
        return draftContentQuery.data.positions
          .filter((row) => row.status === "ACTIVE")
          .map((row) => ({ id: row.entityId, title: row.title }));
      }
      return (
        await api.get<{
          success: true;
          data: { id: string; title: string }[];
        }>("/company/positions", {
          params: { page: 1, limit: 100, status: "ACTIVE" },
        })
      ).data.data;
    },
  });

  const relationsQuery = useQuery({
    queryKey: ["company", "position-relations", draftVersionId ?? "live"],
    enabled: showHierarchyField && (!draftVersionId || Boolean(draftContentQuery.data)),
    queryFn: async () => {
      if (draftVersionId && draftContentQuery.data) {
        return draftContentQuery.data.positionRelations
          .filter((row) => row.status === "ACTIVE" && !row.endDate)
          .map((row) => ({
            childPositionId: row.childPositionEntityId,
            parentPositionId: row.parentPositionEntityId,
          }));
      }
      return (
        await api.get<{
          success: true;
          data: { childPositionId: string; parentPositionId: string }[];
        }>("/company/positions/relations", {
          params: { includeHistory: false },
        })
      ).data.data;
    },
  });

  const departmentsQuery = useQuery({
    queryKey: ["company", companyId, "departments", "for-positions", draftVersionId ?? "live"],
    enabled:
      showDepartmentField &&
      Boolean(companyId) &&
      (!draftVersionId || Boolean(draftContentQuery.data)),
    queryFn: async () => {
      if (draftVersionId && draftContentQuery.data) {
        return draftContentQuery.data.departments
          .filter((row) => row.status === "ACTIVE")
          .map((row) => ({ id: row.entityId, name: row.name }));
      }
      const res = await api.get<{
        success: true;
        data: { items: { id: string; name: string }[] };
      }>(`/companies/${encodeURIComponent(companyId)}/departments`, {
        params: { page: 1, pageSize: 100, status: "ACTIVE" },
      });
      return res.data.data?.items ?? [];
    },
  });
  const [positions, setPositions] = useState<PositionRecord[]>([]);
  const [pagination, setPagination] = useState<
    PositionsResponse["pagination"] | null
  >(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [operationError, setOperationError] = useState("");
  const {
    draft: searchDraft,
    setDraft: setSearchDraft,
    query: search,
  } = useDebouncedSearch({
    onQueryChange: () => {
      setPage(1);
      setIsLoading(true);
    },
  });
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("");
  const [departmentFilterId, setDepartmentFilterId] = useState("");
  const [positionTypeFilter, setPositionTypeFilter] = useState<
    PositionType | ""
  >("");
  const [page, setPage] = useState(1);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [activePosition, setActivePosition] = useState<
    PositionRecord | null | undefined
  >(undefined);
  const [competencyPositionId, setCompetencyPositionId] = useState<
    string | null
  >(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [positionToDelete, setPositionToDelete] =
    useState<PositionRecord | null>(null);
  const [positionToDeactivate, setPositionToDeactivate] =
    useState<PositionRecord | null>(null);
  const [deactivatingId, setDeactivatingId] = useState<string | null>(null);

  const hierarchyHistoryQuery = useQuery({
    queryKey: [
      "company",
      "position-hierarchy-history",
      activePosition?.id ?? "none",
    ],
    enabled: showHierarchyField && Boolean(activePosition?.id) && !draftVersionId,
    queryFn: async () =>
      (
        await api.get<{
          success: true;
          data: {
            id: string;
            parentPosition?: { title: string } | null;
            startDate: string;
            endDate: string | null;
            status: string;
          }[];
        }>(
          `/company/positions/${encodeURIComponent(activePosition!.id)}/hierarchy-relations`,
        )
      ).data.data,
  });

  const blockedParentIds = useMemo(
    () =>
      excludedParentPositionIds(
        relationsQuery.data ?? [],
        activePosition?.id,
      ),
    [relationsQuery.data, activePosition?.id],
  );

  useEffect(() => {
    let isMounted = true;

    const loadDraftList = () => {
      if (!draftVersionId || !draftContentQuery.data) {
        return;
      }
      let items = mapSnapshotPositionsToLiveRecords(
        draftContentQuery.data,
      ) as PositionRecord[];
      if (search) {
        const q = search.toLowerCase();
        items = items.filter(
          (row) =>
            row.title.toLowerCase().includes(q) ||
            row.positionCode.toLowerCase().includes(q),
        );
      }
      if (statusFilter) {
        items = items.filter((row) => row.status === statusFilter);
      }
      if (departmentFilterId) {
        items = items.filter((row) => row.departmentId === departmentFilterId);
      }
      if (positionTypeFilter) {
        items = items.filter((row) => row.positionType === positionTypeFilter);
      }
      const total = items.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      const slice = items.slice((page - 1) * pageSize, page * pageSize);
      if (isMounted) {
        setPositions(slice);
        setPagination({
          page,
          limit: pageSize,
          total,
          totalPages,
          hasNextPage: page < totalPages,
          hasPreviousPage: page > 1,
        });
        setLoadError("");
        setIsLoading(false);
      }
    };

    if (draftVersionId) {
      if (!draftContentQuery.data) {
        if (draftContentQuery.isError && isMounted) {
          setLoadError(
            getApiErrorMessage(draftContentQuery.error, "دریافت فهرست پست‌ها انجام نشد."),
          );
          setIsLoading(false);
        }
        return () => {
          isMounted = false;
        };
      }
      loadDraftList();
      return () => {
        isMounted = false;
      };
    }

    const params = {
      page,
      limit: pageSize,
      ...(search ? { search } : {}),
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(departmentFilterId ? { departmentId: departmentFilterId } : {}),
      ...(positionTypeFilter ? { positionType: positionTypeFilter } : {}),
    };

    api
      .get<PositionsResponse>("/company/positions", { params })
      .then(({ data }) => {
        if (isMounted) {
          setPositions(data.data);
          setPagination(data.pagination);
          setLoadError("");
        }
      })
      .catch((error: unknown) => {
        if (isMounted) {
          setLoadError(
            getApiErrorMessage(error, "دریافت فهرست پست‌ها انجام نشد."),
          );
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [
    loadAttempt,
    page,
    search,
    statusFilter,
    departmentFilterId,
    positionTypeFilter,
    draftVersionId,
    draftContentQuery.data,
    draftContentQuery.isError,
    draftContentQuery.error,
  ]);

  const hasListFilters =
    Boolean(search.trim()) ||
    Boolean(statusFilter) ||
    Boolean(departmentFilterId) ||
    Boolean(positionTypeFilter);

  const clearListFilters = () => {
    setSearchDraft("");
    setStatusFilter("");
    setDepartmentFilterId("");
    setPositionTypeFilter("");
    setPage(1);
    setIsLoading(true);
  };

  const refreshPositions = () => {
    setLoadError("");
    setIsLoading(true);
    setLoadAttempt((attempt) => attempt + 1);
  };

  const invalidateDraftPositions = async () => {
    await queryClient.invalidateQueries({
      queryKey: ["company", companyId, "org-structure-draft-content", draftVersionId],
    });
    await onDraftMutated?.();
  };

  const savePosition = async (payload: PositionPayload) => {
    if (draftVersionId) {
      const content = draftContentQuery.data;
      if (!content) {
        throw new Error("محتوای پیش‌نویس هنوز بارگذاری نشده است.");
      }
      const draftBody = toDraftPositionBody(payload);
      let positionId = activePosition?.id;
      if (activePosition) {
        await updateDraftPosition(companyId, draftVersionId, activePosition.id, draftBody);
        toast.success("پست سازمانی با موفقیت ویرایش شد.");
      } else {
        const created = await createDraftPosition(companyId, draftVersionId, draftBody);
        positionId = created.entityId;
        toast.success("پست سازمانی با موفقیت ایجاد شد.");
      }
      if (showHierarchyField && positionId) {
        const refreshed = await fetchDraftContent(companyId, draftVersionId);
        await syncDraftPositionParent(
          companyId,
          draftVersionId,
          refreshed,
          positionId,
          payload.parentPositionId ?? null,
        );
      }
      setOperationError("");
      setActivePosition(undefined);
      setPage(1);
      refreshPositions();
      await invalidateDraftPositions();
      if (showHierarchyField) {
        void relationsQuery.refetch();
        void positionOptionsQuery.refetch();
      }
      return;
    }

    if (activePosition) {
      await api.patch(
        `/company/positions/${encodeURIComponent(activePosition.id)}`,
        payload,
      );
      toast.success("پست سازمانی با موفقیت ویرایش شد.");
    } else {
      await api.post("/company/positions", payload);
      toast.success("پست سازمانی با موفقیت ایجاد شد.");
    }

    setOperationError("");
    setActivePosition(undefined);
    setPage(1);
    refreshPositions();
    void queryClient.invalidateQueries({
      queryKey: ["company", companyId, "positions"],
    });
    if (showHierarchyField) {
      void relationsQuery.refetch();
      void positionOptionsQuery.refetch();
    }
  };

  const deactivatePosition = async () => {
    if (!positionToDeactivate) {
      return;
    }

    const position = positionToDeactivate;
    setDeactivatingId(position.id);
    setOperationError("");

    try {
      if (draftVersionId) {
        await updateDraftPosition(companyId, draftVersionId, position.id, {
          status: "INACTIVE",
        });
        await invalidateDraftPositions();
      } else {
        await api.patch(
          `/company/positions/${encodeURIComponent(position.id)}`,
          { status: "INACTIVE" },
        );
      }
      toast.success("پست غیرفعال شد.");
      setPositionToDeactivate(null);
      setPage(1);
      refreshPositions();
    } catch (error) {
      setOperationError(
        getApiErrorMessage(error, "غیرفعال کردن پست انجام نشد."),
      );
    } finally {
      setDeactivatingId(null);
    }
  };

  const deletePosition = async () => {
    if (!positionToDelete) {
      return;
    }

    const position = positionToDelete;
    setDeletingId(position.id);
    setOperationError("");

    try {
      if (draftVersionId) {
        await deleteDraftPosition(companyId, draftVersionId, position.id);
        await invalidateDraftPositions();
      } else {
        await api.delete(`/company/positions/${encodeURIComponent(position.id)}`);
      }
      toast.success("پست سازمانی به‌صورت دائمی حذف شد.");
      setPositionToDelete(null);
      setPage(1);
      refreshPositions();
    } catch (error) {
      setOperationError(getApiErrorMessage(error, "حذف پست انجام نشد."));
    } finally {
      setDeletingId(null);
    }
  };

  const currentPageCount = Math.max(pagination?.totalPages ?? 1, 1);

  return (
    <section className="space-y-5">
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-text-primary">
              پست‌های سازمانی
            </h2>
           
          </div>
          <Button
            type="button"
            onClick={() => {
              setOperationError("");
              setActivePosition(null);
            }}
            className="flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90"
          >
            <Plus className="size-4" aria-hidden="true" />
            پست جدید
          </Button>
        </div>

        <div className="mt-5 flex flex-wrap items-end gap-3">
          <DebouncedSearchField
            id="position-search"
            label="جست‌وجو"
            value={searchDraft}
            onChange={setSearchDraft}
            placeholder="عنوان یا کد پست..."
          />
          <div className="min-w-40">
            <label
              htmlFor="position-status-filter"
              className="mb-2 block text-sm font-medium text-text-primary"
            >
              وضعیت
            </label>
            <Select
              id="position-status-filter"
              value={statusFilter}
              onChange={(event) => {
                const nextStatus = event.currentTarget.value;
                if (isStatusFilter(nextStatus)) {
                  setStatusFilter(nextStatus);
                  setPage(1);
                  setIsLoading(true);
                }
              }}
              className="h-10 w-full rounded-xl border border-border bg-input px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
            >
              <option value="">همه</option>
              <option value="ACTIVE">فعال</option>
              <option value="INACTIVE">غیرفعال</option>
            </Select>
          </div>
          {showDepartmentField ? (
            <div className="min-w-44">
              <label
                htmlFor="position-department-filter"
                className="mb-2 block text-sm font-medium text-text-primary"
              >
                واحد سازمانی
              </label>
              <SearchableDepartmentParentSelect
                companyId={companyId}
                value={departmentFilterId}
                selectedLabel={
                  (departmentsQuery.data ?? []).find(
                    (department) => department.id === departmentFilterId,
                  )?.name
                }
                emptyLabel="همه واحدها"
                className={filterSelectClass}
                onChange={(id) => {
                  setDepartmentFilterId(id);
                  setPage(1);
                  setIsLoading(true);
                }}
              />
            </div>
          ) : null}
          <div className="min-w-40">
            <label
              htmlFor="position-type-filter"
              className="mb-2 block text-sm font-medium text-text-primary"
            >
              نوع پست
            </label>
            <Select
              id="position-type-filter"
              value={positionTypeFilter}
              onChange={(event) => {
                setPositionTypeFilter(
                  event.currentTarget.value as PositionType | "",
                );
                setPage(1);
                setIsLoading(true);
              }}
              className={filterSelectClass}
              aria-label="فیلتر نوع پست"
            >
              <option value="">همه</option>
              {(
                Object.entries(positionTypeLabels) as [PositionType, string][]
              ).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
          {pagination ? (
            <span>
              {toFarsiNumber(String(positions.length))} از{" "}
              {toFarsiNumber(String(pagination.total))} پست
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
      </div>

      {operationError && (
        <p
          className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm leading-6 text-danger"
          role="alert"
        >
          {operationError}
        </p>
      )}
      {loadError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3">
          <p className="text-sm leading-6 text-danger" role="alert">
            {loadError}
          </p>
        </div>
      )}

      <Modal
        isOpen={activePosition !== undefined}
        size="lg"
        title={activePosition ? "ویرایش پست سازمانی" : "ایجاد پست سازمانی"}
        description="اطلاعات اصلی پست را تکمیل کنید. هر پست فقط یک انتساب فعال دارد."
        onClose={() => setActivePosition(undefined)}
      >
        {activePosition !== undefined ? (
          <PositionForm
            key={activePosition?.id ?? "new-position"}
            position={activePosition ?? undefined}
            inModal
            showDepartmentField={showDepartmentField}
            showHierarchyField={showHierarchyField}
            departments={
              departmentsQuery.isError ? [] : (departmentsQuery.data ?? [])
            }
            departmentsLoading={departmentsQuery.isLoading}
            parentOptions={positionOptionsQuery.data ?? []}
            initialParentPositionId={
              activePosition
                ? (relationsQuery.data?.find(
                    (row) => row.childPositionId === activePosition.id,
                  )?.parentPositionId ?? "")
                : ""
            }
            excludedParentPositionIds={blockedParentIds}
            hierarchyHistory={hierarchyHistoryQuery.data ?? []}
            onCancel={() => setActivePosition(undefined)}
            onSubmit={savePosition}
          />
        ) : null}
      </Modal>

      {isLoading ? (
        <div
          className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-surface p-8 text-sm text-text-secondary"
          role="status"
        >
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          در حال دریافت پست‌ها...
        </div>
      ) : positions.length === 0 ? (
        <StructureEmptyState
          title={
            hasListFilters
              ? "پستی با این جستجو پیدا نشد"
              : isDraftWorkspace
                ? "هنوز پستی در پیش‌نویس ثبت نشده"
                : "هنوز پستی ثبت نشده است"
          }
          description={
            hasListFilters
              ? "فیلترها را تغییر دهید یا پاک کنید."
              : isDraftWorkspace
                ? "پس از تعریف واحدها و مشاغل، پست‌های سازمانی را در همین مرحله ثبت کنید."
                : "پست جدید را از دکمه بالای فهرست اضافه کنید."
          }
          secondaryAction={
            hasListFilters ? (
              <Button
                type="button"
                onClick={clearListFilters}
                className="inline-flex h-10 items-center justify-center rounded-xl border border-border bg-input px-4 text-sm font-semibold"
              >
                پاک کردن فیلترها
              </Button>
            ) : null
          }
        />
      ) : (
        <>
          <div className="data-table-viewport rounded-xl border border-border">
            <table className={`min-w-[72rem] ${dataTableClassName}`}>
              <thead className="border-b border-border bg-table-header text-xs text-text-secondary">
                <tr>
                  <th className={dataTableHeadCellClassName}>کد</th>
                  <th className={dataTableHeadCellClassName}>عنوان پست</th>
                  <th className={dataTableHeadCellClassName}>وضعیت</th>
                  <th className={dataTableHeadCellClassName}>ظرفیت</th>
                  <th className={dataTableHeadCellClassName}>واحد</th>
                  <th className={dataTableHeadCellClassName}>سطح پست</th>
                  <th className={dataTableHeadCellClassName}>هدف / شرح</th>
                  <th className={dataTableHeadCellClassName}>عملیات</th>
                </tr>
              </thead>
              <tbody>
            {positions.map((position) => (
              <Fragment key={position.id}>
                <tr className="border-b border-border last:border-b-0">
                  <td className={dataTableBodyCellClassName}>
                    <span
                      dir="ltr"
                      className="block truncate font-mono text-xs text-text-secondary"
                      title={position.positionCode}
                    >
                      {position.positionCode}
                    </span>
                  </td>
                  <td className={dataTableBodyCellClassName}>
                    <span className="block truncate" title={position.title}>
                      {position.title}
                    </span>
                  </td>
                  <td className={dataTableBodyCellClassName}>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        position.status === "ACTIVE"
                          ? "bg-success/10 text-success"
                          : "bg-background text-text-secondary"
                      }`}
                    >
                      {position.status === "ACTIVE" ? "فعال" : "غیرفعال"}
                    </span>
                  </td>
                  <td className={dataTableBodyCellClassName}>
                    {toFarsiNumber(position.capacity)}
                  </td>
                  <td className={dataTableBodyCellClassName}>
                    {position.department?.name ?? "—"}
                  </td>
                  <td className={dataTableBodyCellClassName}>
                    {position.positionType
                      ? positionTypeLabels[position.positionType]
                      : position.isManagerial
                        ? positionTypeLabels.MANAGERIAL
                        : "—"}
                  </td>
                  <td className={dataTableBodyCellClassName}>
                    <span
                      className="block truncate"
                      title={
                        [position.purpose, position.description]
                          .filter(Boolean)
                          .join("\n\n") || ""
                      }
                    >
                      {position.purpose || position.description || "—"}
                    </span>
                  </td>
                  <td className={`${dataTableBodyCellClassName} table-actions-cell`}>
                    <div className={tableActionsClassName}>
                    {showLegacyCompetencyTools ? (
                      <TableActionButton
                        icon={ListChecks}
                        label="شایستگی‌های پست"
                        tone="primary"
                        aria-expanded={competencyPositionId === position.id}
                        aria-controls={`position-competencies-${position.id}`}
                        onClick={() => {
                          setCompetencyPositionId((current) =>
                            current === position.id ? null : position.id,
                          );
                          setOperationError("");
                        }}
                      />
                    ) : null}
                    <TableActionButton
                      icon={Pencil}
                      label="ویرایش پست سازمانی"
                      tone="primary"
                      onClick={() => {
                        setOperationError("");
                        setActivePosition(position);
                      }}
                    />
                    {position.status === "ACTIVE" ? (
                      <TableActionButton
                        icon={Power}
                        label="غیرفعال‌سازی پست سازمانی"
                        tone="warning"
                        disabled={deactivatingId === position.id}
                        onClick={() => {
                          setOperationError("");
                          setPositionToDeactivate(position);
                        }}
                      />
                    ) : null}
                    <TableActionButton
                      icon={deletingId === position.id ? LoaderCircle : Trash2}
                      label="حذف دائمی پست سازمانی"
                      tone="danger"
                      disabled={deletingId === position.id}
                      onClick={() => {
                        setOperationError("");
                        setPositionToDelete(position);
                      }}
                      className={deletingId === position.id ? "[&_svg]:animate-spin" : ""}
                    />
                    </div>
                  </td>
                </tr>
                {showLegacyCompetencyTools &&
                  competencyPositionId === position.id && (
                    <tr>
                      <td colSpan={8} className="table-actions-cell px-4 py-4">
                        <div
                          id={`position-competencies-${position.id}`}
                          className="table-content-cell"
                        >
                          <CompetencyRequirementsPanel
                            companyId={companyId}
                            resourceType="positions"
                            resourceId={position.id}
                            resourceTitle={position.title}
                            resourceNoun="پست"
                          />
                        </div>
                      </td>
                    </tr>
                  )}
              </Fragment>
            ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3">
            <p className="text-sm text-text-secondary">
              {toFarsiNumber(pagination?.total ?? positions.length)} پست — صفحه{" "}
              {toFarsiNumber(pagination?.page ?? page)} از{" "}
              {toFarsiNumber(currentPageCount)}
            </p>
            <PaginationControls
              page={pagination?.page ?? page}
              totalPages={currentPageCount}
              disabled={isLoading}
              onPageChange={(nextPage) => {
                setPage(nextPage);
                setIsLoading(true);
              }}
            />
          </div>
        </>
      )}
      <Modal
        isOpen={positionToDeactivate !== null}
        title="غیرفعال کردن پست سازمانی"
        description="پست از فهرست فعال خارج می‌شود؛ رکورد حذف نمی‌شود و برای تاریخچه و گزارش در سیستم می‌ماند."
        onClose={() => {
          setPositionToDeactivate(null);
          setOperationError("");
        }}
        closeDisabled={deactivatingId !== null}
        footer={
          <>
            <Button
              type="button"
              onClick={() => {
                setPositionToDeactivate(null);
                setOperationError("");
              }}
              disabled={deactivatingId !== null}
              className="h-10 rounded-xl border border-border px-4 text-sm font-medium text-text-secondary"
            >
              انصراف
            </Button>
            <Button
              type="button"
              onClick={() => void deactivatePosition()}
              disabled={!positionToDeactivate || deactivatingId !== null}
              className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white"
            >
              {deactivatingId !== null ? "در حال ثبت…" : "تأیید غیرفعال"}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-6 text-text-secondary">
          پست «{positionToDeactivate?.title}» غیرفعال شود؟ اگر انتساب کارمند
          فعال یا وابستگی سازمانی داشته باشد، غیرفعال‌سازی رد می‌شود.
        </p>
        {operationError && positionToDeactivate ? (
          <p className="mt-3 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
            {operationError}
          </p>
        ) : null}
      </Modal>
      <Modal
        isOpen={positionToDelete !== null}
        title="حذف دائمی پست سازمانی"
        description="این عملیات قابل بازگشت نیست."
        onClose={() => {
          setPositionToDelete(null);
          setOperationError("");
        }}
        closeDisabled={deletingId !== null}
        footer={
          <>
            <Button
              type="button"
              onClick={() => {
                setPositionToDelete(null);
                setOperationError("");
              }}
              disabled={deletingId !== null}
              className="h-10 rounded-xl border border-border px-4 text-sm font-medium text-text-secondary hover:bg-surface-hover disabled:opacity-50"
            >
              انصراف
            </Button>
            <Button
              type="button"
              onClick={() => void deletePosition()}
              disabled={!positionToDelete || deletingId !== null}
              className="h-10 rounded-xl bg-danger px-4 text-sm font-semibold text-white hover:bg-danger/90 disabled:opacity-50"
            >
              {deletingId !== null ? "در حال حذف..." : "حذف دائمی"}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-6 text-text-secondary">
          پست «{positionToDelete?.title}» به‌صورت دائمی حذف شود؟ ارتباط‌های
          تنظیم ساختار (پست–شغل، شایستگی، سلسله‌مراتب پست) در صورت نبود
          انتساب کارمند خودکار پاک می‌شوند. انتساب کارمند یا «پست مدیر
          واحد» مانع حذف است؛ در آن صورت از وضعیت غیرفعال استفاده کنید.
        </p>
        {operationError && (
          <p
            className="mt-3 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm leading-6 text-danger"
            role="alert"
          >
            {operationError}
          </p>
        )}
      </Modal>
    </section>
  );
}
