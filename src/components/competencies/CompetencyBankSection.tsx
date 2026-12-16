import { Select } from "../ui/Select";
import { Fragment, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  Pencil,
  Plus,
  Layers3,
  Trash2,
} from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import {
  dataTableBodyCellClassName,
  dataTableClassName,
  dataTableHeadCellClassName,
  rowActionButtonClassName,
  rowActionButtonDangerClassName,
  rowActionButtonPrimaryClassName,
  tableActionsClassName,
} from "../ui/tableStyles";
import { Modal } from "../ui/Modal";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import { CompetencyForm } from "./CompetencyForm";
import {
  DebouncedSearchField,
  useDebouncedSearch,
} from "../../hooks/useDebouncedSearch";
import { CompetencyLevelsPanel } from "./CompetencyLevelsPanel";
import { CompetencyDeleteDependenciesModal } from "./CompetencyDeleteDependenciesModal";
import {
  impactFromDeleteError,
  type CompetencyDeleteImpact,
} from "./competencyDeleteImpact";
import type { CategoryParentOption } from "./CompetencyCategoryTree";
import type {
  CompetencyFormValues,
  CompetencyPayload,
  CompetencyStatus,
  CompetencyType,
  MeasurementMethod,
} from "./competencySchema";

type Competency = {
  id: string;
  companyId: string;
  categoryId: string | null;
  code: string | null;
  name: string;
  description: string | null;
  competencyType: CompetencyType | null;
  measurementMethod: MeasurementMethod | null;
  status: CompetencyStatus;
  _count: {
    levels: number;
  };
};

type CompetencyListResponse = {
  success: true;
  data: Competency[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
};

type CategoryListResponse = {
  success: true;
  data: {
    id: string;
    name: string;
    parent: { id: string; name: string } | null;
  }[];
};

type CompetencyResponse = {
  success: true;
  message: string;
  data: Competency;
};

type ActiveCompetencyForm =
  | { mode: "create" }
  | { mode: "edit"; competency: Competency };

type StatusFilter = "" | CompetencyStatus;

const pageSize = 10;

const typeLabels: Record<NonNullable<Competency["competencyType"]>, string> = {
  GENERAL: "عمومی",
  SPECIALIZED: "تخصصی",
  MANAGERIAL: "مدیریتی",
  BEHAVIORAL: "رفتاری",
};

const measurementLabels: Record<
  NonNullable<Competency["measurementMethod"]>,
  string
> = {
  EXAM: "آزمون",
  OBSERVATION: "مشاهده",
  INTERVIEW: "مصاحبه",
  ASSESSMENT: "ارزیابی",
};

const emptyValues: CompetencyFormValues = {
  categoryId: "",
  name: "",
  description: "",
  competencyType: "",
  measurementMethod: "",
  status: "ACTIVE",
};

function isStatusFilter(value: string): value is StatusFilter {
  return value === "" || value === "ACTIVE" || value === "INACTIVE";
}

function categoryPath(
  category: CategoryListResponse["data"][number],
  categoriesById: Map<string, CategoryListResponse["data"][number]>,
  visited = new Set<string>(),
): string {
  if (visited.has(category.id)) {
    return category.name;
  }
  visited.add(category.id);

  const parent = category.parent
    ? categoriesById.get(category.parent.id)
    : undefined;
  return parent
    ? `${categoryPath(parent, categoriesById, visited)} / ${category.name}`
    : category.name;
}

function toCategoryOptions(
  categories: CategoryListResponse["data"],
): CategoryParentOption[] {
  const categoriesById = new Map(categories.map((category) => [category.id, category]));
  return categories.map((category) => ({
    id: category.id,
    label: categoryPath(category, categoriesById),
  }));
}

function toFormValues(competency: Competency): CompetencyFormValues {
  return {
    categoryId: competency.categoryId ?? "",
    name: competency.name,
    description: competency.description ?? "",
    competencyType: competency.competencyType ?? "",
    measurementMethod: competency.measurementMethod ?? "",
    status: competency.status,
  };
}

function competencyEndpoint(companyId: string) {
  return `/companies/${encodeURIComponent(companyId)}/competencies`;
}

export function CompetencyBankSection({
  companyId,
  categoryRevision,
}: {
  companyId: string;
  categoryRevision: number;
}) {
  const [competencies, setCompetencies] = useState<Competency[]>([]);
  const [categoryOptions, setCategoryOptions] = useState<
    CategoryParentOption[]
  >([]);
  const [categoryLoadError, setCategoryLoadError] = useState("");
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);
  const [loadedCategoryRevision, setLoadedCategoryRevision] = useState<
    number | null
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
  const [pagination, setPagination] =
    useState<CompetencyListResponse["pagination"] | null>(null);
  const [listAttempt, setListAttempt] = useState(0);
  const [activeForm, setActiveForm] = useState<ActiveCompetencyForm | null>(
    null,
  );
  const [expandedLevelsId, setExpandedLevelsId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [competencyToDelete, setCompetencyToDelete] =
    useState<Competency | null>(null);
  const [deleteImpact, setDeleteImpact] = useState<CompetencyDeleteImpact | null>(
    null,
  );
  const [impactModalOpen, setImpactModalOpen] = useState(false);
  const [impactLoading, setImpactLoading] = useState(false);
  const [impactLoadError, setImpactLoadError] = useState("");
  const [checkingDependencies, setCheckingDependencies] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const params = {
      page,
      limit: pageSize,
      ...(search ? { search } : {}),
      ...(statusFilter ? { status: statusFilter } : {}),
    };

    api
      .get<CompetencyListResponse>(competencyEndpoint(companyId), { params })
      .then(({ data }) => {
        if (isMounted) {
          setCompetencies(data.data);
          setPagination(data.pagination);
          setLoadError("");
        }
      })
      .catch((error: unknown) => {
        if (isMounted) {
          setLoadError(
            getApiErrorMessage(error, "دریافت بانک شایستگی انجام نشد."),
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
  }, [companyId, listAttempt, page, search, statusFilter]);

  useEffect(() => {
    let isMounted = true;

    api
      .get<CategoryListResponse>("/company/competency-categories", {
        params: { view: "flat" },
      })
      .then(({ data }) => {
        if (isMounted) {
          setCategoryOptions(toCategoryOptions(data.data));
          setCategoryLoadError("");
          setLoadedCategoryRevision(categoryRevision);
        }
      })
      .catch((error: unknown) => {
        if (isMounted) {
          setCategoryLoadError(
            getApiErrorMessage(error, "دریافت فهرست دسته‌بندی‌ها انجام نشد."),
          );
          setLoadedCategoryRevision(categoryRevision);
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoadingCategories(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [categoryRevision]);

  const categoriesById = useMemo(
    () => new Map(categoryOptions.map(({ id, label }) => [id, label])),
    [categoryOptions],
  );

  const refreshList = () => {
    setLoadError("");
    setIsLoading(true);
    setListAttempt((attempt) => attempt + 1);
  };

  const categoriesAreLoading =
    isLoadingCategories || loadedCategoryRevision !== categoryRevision;

  const saveCompetency = async (payload: CompetencyPayload) => {
    if (activeForm?.mode === "edit") {
      await api.patch<CompetencyResponse>(
        `${competencyEndpoint(companyId)}/${encodeURIComponent(activeForm.competency.id)}`,
        payload,
      );
      toast.success("شایستگی با موفقیت ویرایش شد.");
    } else {
      await api.post<CompetencyResponse>(
        competencyEndpoint(companyId),
        payload,
      );
      toast.success("شایستگی با موفقیت ایجاد شد.");
      setPage(1);
    }

    setOperationError("");
    setActiveForm(null);
    refreshList();
  };

  const resetDeleteFlow = () => {
    setCompetencyToDelete(null);
    setDeleteImpact(null);
    setImpactModalOpen(false);
    setImpactLoading(false);
    setImpactLoadError("");
    setCheckingDependencies(false);
    setOperationError("");
  };

  const impactEndpoint = (competencyId: string) =>
    `${competencyEndpoint(companyId)}/${encodeURIComponent(competencyId)}/delete-impact`;

  const fetchDeleteImpact = async (competencyId: string) => {
    const { data } = await api.get<{ success: true; data: CompetencyDeleteImpact }>(
      impactEndpoint(competencyId),
    );
    return data.data;
  };

  const performPermanentDelete = async (competency: Competency) => {
    setDeletingId(competency.id);
    setOperationError("");
    try {
      await api.delete(
        `${competencyEndpoint(companyId)}/${encodeURIComponent(competency.id)}`,
      );
      toast.success("شایستگی به‌صورت دائمی حذف شد.");
      resetDeleteFlow();
      refreshList();
    } catch (error) {
      const impact = impactFromDeleteError(error);
      if (impact) {
        setDeleteImpact({
          ...impact,
          competencyId: competency.id,
          competencyName: competency.name,
        });
        setImpactModalOpen(true);
        setImpactLoadError("");
      } else {
        setOperationError(
          getApiErrorMessage(error, "حذف شایستگی انجام نشد."),
        );
      }
    } finally {
      setDeletingId(null);
    }
  };

  const beginDeleteAfterConfirm = async () => {
    if (!competencyToDelete) return;

    const competency = competencyToDelete;
    setCheckingDependencies(true);
    setOperationError("");
    setImpactLoadError("");
    try {
      const impact = await fetchDeleteImpact(competency.id);
      setDeleteImpact(impact);
      if (impact.canDelete) {
        await performPermanentDelete(competency);
        return;
      }
      setImpactModalOpen(true);
    } catch (error) {
      setOperationError(
        getApiErrorMessage(error, "بررسی وابستگی‌های شایستگی انجام نشد."),
      );
    } finally {
      setCheckingDependencies(false);
    }
  };

  const recheckDeleteImpact = async () => {
    if (!competencyToDelete) return;

    setImpactLoading(true);
    setImpactLoadError("");
    try {
      const impact = await fetchDeleteImpact(competencyToDelete.id);
      setDeleteImpact(impact);
    } catch (error) {
      setImpactLoadError(
        getApiErrorMessage(error, "به‌روزرسانی گزارش وابستگی انجام نشد."),
      );
    } finally {
      setImpactLoading(false);
    }
  };

  const startCreate = () => {
    setOperationError("");
    setActiveForm({ mode: "create" });
  };

  const startEdit = (competency: Competency) => {
    setOperationError("");
    setActiveForm({ mode: "edit", competency });
  };

  const currentPageCount = Math.max(pagination?.totalPages ?? 1, 1);
  const initialValues =
    activeForm?.mode === "edit"
      ? toFormValues(activeForm.competency)
      : emptyValues;

  return (
    <section className="space-y-5">
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-text-primary">
              بانک شایستگی
            </h2>
            <p className="mt-1 text-sm leading-6 text-text-secondary">
              شایستگی‌های مشترک شرکت را جست‌وجو و مدیریت کنید.
            </p>
          </div>
          <Button
            type="button"
            onClick={startCreate}
            className="flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90"
          >
            <Plus className="size-4" aria-hidden="true" />
            شایستگی جدید
          </Button>
        </div>

        <div className="mt-5 flex flex-wrap items-end gap-3">
          <DebouncedSearchField
            id="competency-search"
            label="جست‌وجو"
            value={searchDraft}
            onChange={setSearchDraft}
            placeholder="نام یا کد شایستگی..."
          />
          <div className="min-w-44">
            <label
              htmlFor="competency-status-filter"
              className="mb-2 block text-sm font-medium text-text-primary"
            >
              وضعیت
            </label>
            <Select
              id="competency-status-filter"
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

      {activeForm && (
        <Modal
          isOpen
          title={activeForm.mode === "edit" ? "ویرایش شایستگی" : "شایستگی جدید"}
          description="مشخصات شایستگی را وارد کنید. دسته‌بندی، نوع و روش سنجش اختیاری هستند."
          onClose={() => setActiveForm(null)}
          size="lg"
        >
          <CompetencyForm
            key={
              activeForm.mode === "edit"
                ? activeForm.competency.id
                : "new-competency"
            }
            initialValues={initialValues}
            categoryOptions={categoryOptions}
            categoryLoadError={categoryLoadError}
            isLoadingCategories={categoriesAreLoading}
            isEditing={activeForm.mode === "edit"}
            inModal
            onCancel={() => setActiveForm(null)}
            onSubmit={saveCompetency}
          />
        </Modal>
      )}

      {isLoading ? (
        <div
          className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-surface p-8 text-sm text-text-secondary"
          role="status"
        >
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          در حال دریافت شایستگی‌ها...
        </div>
      ) : competencies.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center">
          <p className="text-sm font-semibold text-text-primary">
            شایستگی‌ای با این شرایط پیدا نشد.
          </p>
        </div>
      ) : (
        <>
          <div className="data-table-viewport rounded-xl border border-border">
            <table className={`min-w-[72rem] ${dataTableClassName}`}>
              <thead className="border-b border-border bg-background text-xs text-text-secondary">
                <tr>
                  <th className={dataTableHeadCellClassName}>نام شایستگی</th>
                  <th className={dataTableHeadCellClassName}>وضعیت</th>
                  <th className={dataTableHeadCellClassName}>دسته</th>
                  <th className={dataTableHeadCellClassName}>نوع</th>
                  <th className={dataTableHeadCellClassName}>روش سنجش</th>
                  <th className={dataTableHeadCellClassName}>سطح‌ها</th>
                  <th className={dataTableHeadCellClassName}>توضیحات</th>
                  <th className={dataTableHeadCellClassName}>عملیات</th>
                </tr>
              </thead>
              <tbody>
            {competencies.map((competency) => (
              <Fragment key={competency.id}>
                <tr className="border-b border-border last:border-b-0">
                  <td className={dataTableBodyCellClassName}>
                    <span className="block truncate" title={competency.name}>
                        {competency.name}
                    </span>
                  </td>
                  <td className={dataTableBodyCellClassName}>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        competency.status === "ACTIVE"
                          ? "bg-success/10 text-success"
                          : "bg-background text-text-secondary"
                      }`}
                    >
                      {competency.status === "ACTIVE" ? "فعال" : "غیرفعال"}
                    </span>
                  </td>
                  <td className={dataTableBodyCellClassName}>
                    {competency.categoryId
                      ? categoriesById.get(competency.categoryId) ??
                        "دسته‌بندی ثبت‌شده"
                      : "—"}
                  </td>
                  <td className={dataTableBodyCellClassName}>
                    {competency.competencyType
                      ? typeLabels[competency.competencyType]
                      : "—"}
                  </td>
                  <td className={dataTableBodyCellClassName}>
                    {competency.measurementMethod
                      ? measurementLabels[competency.measurementMethod]
                      : "—"}
                  </td>
                  <td className={dataTableBodyCellClassName}>
                    {toFarsiNumber(competency._count.levels)}
                  </td>
                  <td className={dataTableBodyCellClassName}>
                    <span
                      className="block truncate"
                      title={competency.description ?? ""}
                    >
                      {competency.description || "—"}
                    </span>
                  </td>
                  <td className={`${dataTableBodyCellClassName} table-actions-cell`}>
                    <div className={tableActionsClassName}>
                    <Button
                      type="button"
                      onClick={() =>
                        setExpandedLevelsId((current) =>
                          current === competency.id ? null : competency.id,
                        )
                      }
                      className={rowActionButtonPrimaryClassName}
                    >
                      <Layers3 className="size-4" aria-hidden="true" />
                      سطح‌ها
                    </Button>
                    <Button
                      type="button"
                      onClick={() => startEdit(competency)}
                      className={rowActionButtonClassName}
                    >
                      <Pencil className="size-4" aria-hidden="true" />
                      ویرایش
                    </Button>
                    <Button
                      type="button"
                      disabled={deletingId === competency.id}
                      onClick={() => {
                        setOperationError("");
                        setCompetencyToDelete(competency);
                      }}
                      className={rowActionButtonDangerClassName}
                    >
                      {deletingId === competency.id ? (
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
                {expandedLevelsId === competency.id && (
                  <tr>
                    <td colSpan={8} className="table-actions-cell px-4 py-4">
                      <div className="table-content-cell">
                        <CompetencyLevelsPanel
                          key={competency.id}
                          competencyId={competency.id}
                          competencyName={competency.name}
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
              {toFarsiNumber(pagination?.total ?? competencies.length)} شایستگی — صفحه{" "}
              {toFarsiNumber(pagination?.page ?? page)} از {toFarsiNumber(currentPageCount)}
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
        isOpen={competencyToDelete !== null && !impactModalOpen}
        title="حذف دائمی شایستگی"
        description="این عملیات قابل بازگشت نیست."
        onClose={resetDeleteFlow}
        closeDisabled={checkingDependencies || deletingId !== null}
        footer={
          <>
            <Button
              type="button"
              onClick={resetDeleteFlow}
              disabled={checkingDependencies || deletingId !== null}
              className="h-10 rounded-xl border border-border px-4 text-sm font-medium text-text-secondary hover:bg-background disabled:opacity-50"
            >
              انصراف
            </Button>
            <Button
              type="button"
              onClick={() => void beginDeleteAfterConfirm()}
              disabled={
                !competencyToDelete ||
                checkingDependencies ||
                deletingId !== null
              }
              className="h-10 rounded-xl bg-danger px-4 text-sm font-semibold text-white hover:bg-danger/90 disabled:opacity-50"
            >
              {checkingDependencies
                ? "در حال بررسی..."
                : deletingId !== null
                  ? "در حال حذف..."
                  : "ادامه و بررسی وابستگی‌ها"}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-6 text-text-secondary">
          شایستگی «{competencyToDelete?.name}» و سطح‌های وابسته به آن برای همیشه
          حذف شوند؟ ابتدا وابستگی‌ها در سیستم بررسی می‌شود. غیرفعال‌سازی شایستگی
          جدا از حذف دائمی است و تاریخچه ارزیابی‌ها را حفظ می‌کند.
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

      <CompetencyDeleteDependenciesModal
        isOpen={impactModalOpen && competencyToDelete !== null}
        competencyName={competencyToDelete?.name ?? ""}
        impact={deleteImpact}
        isLoading={impactLoading}
        loadError={impactLoadError}
        isDeleting={deletingId === competencyToDelete?.id}
        onClose={resetDeleteFlow}
        onRecheck={() => void recheckDeleteImpact()}
        onConfirmDelete={() => {
          if (competencyToDelete) {
            void performPermanentDelete(competencyToDelete);
          }
        }}
      />
    </section>
  );
}
