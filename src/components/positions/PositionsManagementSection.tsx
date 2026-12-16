import { Select } from "../ui/Select";
import { Fragment, useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ChevronLeft,
  ChevronRight,
  ListChecks,
  LoaderCircle,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { CompetencyRequirementsPanel } from "../competency-requirements/CompetencyRequirementsPanel";
import { Button } from "../ui/Button";
import {
  dataTableBodyCellClassName,
  dataTableClassName,
  dataTableHeadCellClassName,
  rowActionButtonClassName,
  rowActionButtonDangerClassName,
  tableActionsClassName,
} from "../ui/tableStyles";
import { Modal } from "../ui/Modal";
import { PositionForm } from "./PositionForm";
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
  ManagementLevel,
} from "./positionSchema";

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

const positionTypeLabels: Record<PositionType, string> = {
  MANAGERIAL: "مدیریتی",
  SUPERVISORY: "سرپرستی",
  EXPERT: "تخصصی",
  OPERATIONAL: "عملیاتی",
  ADMINISTRATIVE: "اداری",
  SUPPORT: "پشتیبانی",
  TRAINEE: "کارآموزی",
};

const managementLevelLabels: Record<ManagementLevel, string> = {
  TOP: "ارشد",
  MIDDLE: "میانی",
  FIRST_LINE: "خط اول",
};

function isStatusFilter(value: string): value is StatusFilter {
  return value === "" || value === "ACTIVE" || value === "INACTIVE";
}

export function PositionsManagementSection({
  companyId,
  showLegacyCompetencyTools = true,
  showDepartmentField = false,
  showHierarchyField = false,
}: {
  companyId: string;
  showLegacyCompetencyTools?: boolean;
  showDepartmentField?: boolean;
  showHierarchyField?: boolean;
}) {
  const queryClient = useQueryClient();
  const positionOptionsQuery = useQuery({
    queryKey: ["company", "positions", "parent-options"],
    enabled: showHierarchyField,
    queryFn: async () =>
      (
        await api.get<{
          success: true;
          data: { id: string; title: string }[];
        }>("/company/positions", {
          params: { page: 1, limit: 100, status: "ACTIVE" },
        })
      ).data.data,
  });

  const relationsQuery = useQuery({
    queryKey: ["company", "position-relations"],
    enabled: showHierarchyField,
    queryFn: async () =>
      (
        await api.get<{
          success: true;
          data: { childPositionId: string; parentPositionId: string }[];
        }>("/company/positions/relations")
      ).data.data,
  });

  const departmentsQuery = useQuery({
    queryKey: ["company", companyId, "departments", "for-positions"],
    enabled: showDepartmentField && Boolean(companyId),
    queryFn: async () => {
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
    const params = {
      page,
      limit: pageSize,
      ...(search ? { search } : {}),
      ...(statusFilter ? { status: statusFilter } : {}),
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
  }, [loadAttempt, page, search, statusFilter]);

  const refreshPositions = () => {
    setLoadError("");
    setIsLoading(true);
    setLoadAttempt((attempt) => attempt + 1);
  };

  const savePosition = async (payload: PositionPayload) => {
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
      await api.patch(
        `/company/positions/${encodeURIComponent(position.id)}`,
        { status: "INACTIVE" },
      );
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
      await api.delete(`/company/positions/${encodeURIComponent(position.id)}`);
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
              className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
            >
              <option value="">همه</option>
              <option value="ACTIVE">فعال</option>
              <option value="INACTIVE">غیرفعال</option>
            </Select>
          </div>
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
        description="اطلاعات اصلی پست را تکمیل کنید. ظرفیت، حداکثر تعداد انتساب‌های فعال این پست است."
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
            parentOptions={positionOptionsQuery.data ?? []}
            initialParentPositionId={
              activePosition
                ? (relationsQuery.data?.find(
                    (row) => row.childPositionId === activePosition.id,
                  )?.parentPositionId ?? "")
                : ""
            }
            excludedParentPositionIds={blockedParentIds}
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
        <div className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center">
          <p className="text-sm font-semibold text-text-primary">
            پستی با این شرایط پیدا نشد.
          </p>
        </div>
      ) : (
        <>
          <div className="data-table-viewport rounded-xl border border-border">
            <table className={`min-w-[72rem] ${dataTableClassName}`}>
              <thead className="border-b border-border bg-background text-xs text-text-secondary">
                <tr>
                  <th className={dataTableHeadCellClassName}>عنوان پست</th>
                  <th className={dataTableHeadCellClassName}>وضعیت</th>
                  <th className={dataTableHeadCellClassName}>ظرفیت</th>
                  <th className={dataTableHeadCellClassName}>واحد</th>
                  <th className={dataTableHeadCellClassName}>نوع</th>
                  <th className={dataTableHeadCellClassName}>سطح مدیریتی</th>
                  <th className={dataTableHeadCellClassName}>هدف / شرح</th>
                  <th className={dataTableHeadCellClassName}>عملیات</th>
                </tr>
              </thead>
              <tbody>
            {positions.map((position) => (
              <Fragment key={position.id}>
                <tr className="border-b border-border last:border-b-0">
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
                      : "—"}
                  </td>
                  <td className={dataTableBodyCellClassName}>
                    {position.isManagerial && position.managementLevel
                      ? managementLevelLabels[position.managementLevel]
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
                      <Button
                        type="button"
                        aria-expanded={competencyPositionId === position.id}
                        aria-controls={`position-competencies-${position.id}`}
                        onClick={() => {
                          setCompetencyPositionId((current) =>
                            current === position.id ? null : position.id,
                          );
                          setOperationError("");
                        }}
                        className={rowActionButtonClassName}
                      >
                        <ListChecks className="size-4" aria-hidden="true" />
                        شایستگی‌ها (قدیمی)
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      onClick={() => {
                        setOperationError("");
                        setActivePosition(position);
                      }}
                      className={rowActionButtonClassName}
                    >
                      <Pencil className="size-4" aria-hidden="true" />
                      ویرایش
                    </Button>
                    {position.status === "ACTIVE" ? (
                      <Button
                        type="button"
                        disabled={deactivatingId === position.id}
                        onClick={() => {
                          setOperationError("");
                          setPositionToDeactivate(position);
                        }}
                        className={rowActionButtonClassName}
                      >
                        غیرفعال
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      disabled={deletingId === position.id}
                      onClick={() => {
                        setOperationError("");
                        setPositionToDelete(position);
                      }}
                      className={rowActionButtonDangerClassName}
                    >
                      {deletingId === position.id ? (
                        <LoaderCircle
                          className="size-4 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <Trash2 className="size-4" aria-hidden="true" />
                      )}
                      حذف دائمی
                    </Button>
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
            <div className="flex gap-2">
              <Button
                type="button"
                disabled={!pagination?.hasPreviousPage || isLoading}
                onClick={() => {
                  setPage((current) => Math.max(current - 1, 1));
                  setIsLoading(true);
                }}
                className="flex h-9 items-center gap-1 rounded-lg border border-border px-3 text-sm text-text-secondary hover:bg-background disabled:opacity-40"
              >
                <ChevronRight className="size-4" aria-hidden="true" />
                قبلی
              </Button>
              <Button
                type="button"
                disabled={!pagination?.hasNextPage || isLoading}
                onClick={() => {
                  setPage((current) => current + 1);
                  setIsLoading(true);
                }}
                className="flex h-9 items-center gap-1 rounded-lg border border-border px-3 text-sm text-text-secondary hover:bg-background disabled:opacity-40"
              >
                بعدی
                <ChevronLeft className="size-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </>
      )}
      <Modal
        isOpen={positionToDeactivate !== null}
        title="غیرفعال کردن پست سازمانی"
        description="پست از فهرست فعال خارج می‌شود اما در سیستم باقی می‌ماند."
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
              className="h-10 rounded-xl border border-border px-4 text-sm font-medium text-text-secondary hover:bg-background disabled:opacity-50"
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
