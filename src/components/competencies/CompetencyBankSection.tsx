import { useEffect, useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Layers3,
  Trash2,
} from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Modal } from "../ui/Modal";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import { CompetencyForm } from "./CompetencyForm";
import { CompetencyLevelsPanel } from "./CompetencyLevelsPanel";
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
  const [searchDraft, setSearchDraft] = useState("");
  const [search, setSearch] = useState("");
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

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextSearch = searchDraft.trim();
    if (nextSearch === search && page === 1) {
      refreshList();
      return;
    }

    setPage(1);
    setSearch(nextSearch);
    setIsLoading(true);
  };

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

  const deleteCompetency = async () => {
    if (!competencyToDelete) {
      return;
    }

    const competency = competencyToDelete;
    setDeletingId(competency.id);
    setOperationError("");
    try {
      await api.delete(
        `${competencyEndpoint(companyId)}/${encodeURIComponent(competency.id)}`,
      );
      toast.success("شایستگی به‌صورت دائمی حذف شد.");
      setCompetencyToDelete(null);
      refreshList();
    } catch (error) {
      setOperationError(
        getApiErrorMessage(error, "حذف شایستگی انجام نشد."),
      );
    } finally {
      setDeletingId(null);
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

        <form
          className="mt-5 flex flex-wrap items-end gap-3"
          onSubmit={submitSearch}
        >
          <div className="relative min-w-56 flex-1 sm:max-w-md">
            <label
              htmlFor="competency-search"
              className="mb-2 block text-sm font-medium text-text-primary"
            >
              جست‌وجو
            </label>
            <Search
              className="pointer-events-none absolute right-3 top-[2.65rem] size-4 text-text-secondary"
              aria-hidden="true"
            />
            <Input
              id="competency-search"
              value={searchDraft}
              onChange={(event) => setSearchDraft(event.currentTarget.value)}
              placeholder="نام یا کد شایستگی..."
              className="h-10 w-full rounded-xl border border-border bg-background py-2 pl-3 pr-9 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
          </div>
          <div className="min-w-44">
            <label
              htmlFor="competency-status-filter"
              className="mb-2 block text-sm font-medium text-text-primary"
            >
              وضعیت
            </label>
            <select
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
            </select>
          </div>
          <Button
            type="submit"
            className="flex h-10 items-center gap-2 rounded-xl border border-border px-4 text-sm font-medium text-text-primary hover:bg-background"
          >
            <SlidersHorizontal className="size-4" aria-hidden="true" />
            اعمال جست‌وجو
          </Button>
        </form>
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
          onCancel={() => setActiveForm(null)}
          onSubmit={saveCompetency}
        />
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
          <ul className="space-y-3">
            {competencies.map((competency) => (
              <li
                key={competency.id}
                className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="break-words text-base font-bold text-text-primary">
                        {competency.name}
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          competency.status === "ACTIVE"
                            ? "bg-success/10 text-success"
                            : "bg-background text-text-secondary"
                        }`}
                      >
                        {competency.status === "ACTIVE" ? "فعال" : "غیرفعال"}
                      </span>
                      {competency.code && (
                        <span className="rounded-full bg-background px-2.5 py-1 text-xs text-text-secondary">
                          کد: <bdi>{toFarsiNumber(competency.code)}</bdi>
                        </span>
                      )}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2 text-xs text-text-secondary">
                      {competency.categoryId && (
                        <span className="rounded-lg border border-border px-2 py-1">
                          دسته:{" "}
                          {categoriesById.get(competency.categoryId) ??
                            "دسته‌بندی ثبت‌شده"}
                        </span>
                      )}
                      {competency.competencyType && (
                        <span className="rounded-lg border border-border px-2 py-1">
                          {typeLabels[competency.competencyType]}
                        </span>
                      )}
                      {competency.measurementMethod && (
                        <span className="rounded-lg border border-border px-2 py-1">
                          سنجش: {measurementLabels[competency.measurementMethod]}
                        </span>
                      )}
                      <span className="rounded-lg border border-border px-2 py-1">
                        {toFarsiNumber(competency._count.levels)} سطح
                      </span>
                    </div>
                    {competency.description && (
                      <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-text-secondary">
                        {competency.description}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    <Button
                      type="button"
                      onClick={() =>
                        setExpandedLevelsId((current) =>
                          current === competency.id ? null : competency.id,
                        )
                      }
                      className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-primary hover:bg-primary-light"
                    >
                      <Layers3 className="size-4" aria-hidden="true" />
                      سطح‌ها
                    </Button>
                    <Button
                      type="button"
                      onClick={() => startEdit(competency)}
                      className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-text-secondary hover:bg-background"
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
                      className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-danger hover:bg-danger/10 disabled:opacity-50"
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
                </div>

                {expandedLevelsId === competency.id && (
                  <CompetencyLevelsPanel
                    key={competency.id}
                    competencyId={competency.id}
                    competencyName={competency.name}
                  />
                )}
              </li>
            ))}
          </ul>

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
        isOpen={competencyToDelete !== null}
        title="حذف دائمی شایستگی"
        description="این عملیات قابل بازگشت نیست."
        onClose={() => {
          setCompetencyToDelete(null);
          setOperationError("");
        }}
        closeDisabled={deletingId !== null}
        footer={
          <>
            <Button
              type="button"
              onClick={() => {
                setCompetencyToDelete(null);
                setOperationError("");
              }}
              disabled={deletingId !== null}
              className="h-10 rounded-xl border border-border px-4 text-sm font-medium text-text-secondary hover:bg-background disabled:opacity-50"
            >
              انصراف
            </Button>
            <Button
              type="button"
              onClick={() => void deleteCompetency()}
              disabled={!competencyToDelete || deletingId !== null}
              className="h-10 rounded-xl bg-danger px-4 text-sm font-semibold text-white hover:bg-danger/90 disabled:opacity-50"
            >
              {deletingId !== null ? "در حال حذف..." : "حذف دائمی"}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-6 text-text-secondary">
          شایستگی «{competencyToDelete?.name}» و سطح‌های وابسته به آن برای همیشه
          حذف شوند؟ اگر در سابقه، ارزیابی، پروفایل یا شغل/پست استفاده شده باشد،
          Backend حذف را رد می‌کند.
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
