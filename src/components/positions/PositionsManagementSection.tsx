import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  ChevronLeft,
  ChevronRight,
  ListChecks,
  LoaderCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { CompetencyRequirementsPanel } from "../competency-requirements/CompetencyRequirementsPanel";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Modal } from "../ui/Modal";
import { PositionForm } from "./PositionForm";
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
}: {
  companyId: string;
}) {
  const [positions, setPositions] = useState<PositionRecord[]>([]);
  const [pagination, setPagination] = useState<
    PositionsResponse["pagination"] | null
  >(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [operationError, setOperationError] = useState("");
  const [searchDraft, setSearchDraft] = useState("");
  const [search, setSearch] = useState("");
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

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextSearch = searchDraft.trim();
    if (nextSearch === search && page === 1) {
      refreshPositions();
      return;
    }

    setPage(1);
    setSearch(nextSearch);
    setIsLoading(true);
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
            <p className="mt-1 text-sm leading-6 text-text-secondary">
              پست‌ها را تعریف کنید و شایستگی‌های موردنیاز هر پست را تنظیم کنید.
            </p>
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

        <form
          className="mt-5 flex flex-wrap items-end gap-3"
          onSubmit={submitSearch}
        >
          <div className="relative min-w-56 flex-1 sm:max-w-md">
            <label
              htmlFor="position-search"
              className="mb-2 block text-sm font-medium text-text-primary"
            >
              جست‌وجو
            </label>
            <Search
              className="pointer-events-none absolute right-3 top-[2.65rem] size-4 text-text-secondary"
              aria-hidden="true"
            />
            <Input
              id="position-search"
              value={searchDraft}
              onChange={(event) => setSearchDraft(event.currentTarget.value)}
              placeholder="عنوان یا کد پست..."
              className="h-10 w-full rounded-xl border border-border bg-background py-2 pl-3 pr-9 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
          </div>
          <div className="min-w-40">
            <label
              htmlFor="position-status-filter"
              className="mb-2 block text-sm font-medium text-text-primary"
            >
              وضعیت
            </label>
            <select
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
            </select>
          </div>
          <Button
            type="submit"
            className="flex h-10 items-center gap-2 rounded-xl border border-border px-4 text-sm font-medium text-text-primary hover:bg-background"
          >
            <Search className="size-4" aria-hidden="true" />
            جست‌وجو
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

      {activePosition !== undefined && (
        <PositionForm
          key={activePosition?.id ?? "new-position"}
          position={activePosition ?? undefined}
          onCancel={() => setActivePosition(undefined)}
          onSubmit={savePosition}
        />
      )}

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
          <ul className="space-y-3">
            {positions.map((position) => (
              <li
                key={position.id}
                className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="break-words text-base font-bold text-text-primary">
                        {position.title}
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          position.status === "ACTIVE"
                            ? "bg-success/10 text-success"
                            : "bg-background text-text-secondary"
                        }`}
                      >
                        {position.status === "ACTIVE" ? "فعال" : "غیرفعال"}
                      </span>
                      <span className="rounded-full bg-background px-2.5 py-1 text-xs text-text-secondary">
                        کد: <bdi>{toFarsiNumber(position.positionCode)}</bdi>
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2 text-xs text-text-secondary">
                      <span className="rounded-lg border border-border px-2 py-1">
                        ظرفیت: {toFarsiNumber(position.capacity)}
                      </span>
                      {position.department && (
                        <span className="rounded-lg border border-border px-2 py-1">
                          واحد: {position.department.name}
                        </span>
                      )}
                      {position.positionType && (
                        <span className="rounded-lg border border-border px-2 py-1">
                          {positionTypeLabels[position.positionType]}
                        </span>
                      )}
                      {position.isManagerial && position.managementLevel && (
                        <span className="rounded-lg border border-border px-2 py-1">
                          سطح مدیریتی:{" "}
                          {managementLevelLabels[position.managementLevel]}
                        </span>
                      )}
                    </div>
                    {position.description && (
                      <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-text-secondary">
                        {position.description}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-1">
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
                      className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-text-secondary hover:bg-background"
                    >
                      <ListChecks className="size-4" aria-hidden="true" />
                      شایستگی‌ها
                    </Button>
                    <Button
                      type="button"
                      onClick={() => {
                        setOperationError("");
                        setActivePosition(position);
                      }}
                      className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-text-secondary hover:bg-background"
                    >
                      <Pencil className="size-4" aria-hidden="true" />
                      ویرایش
                    </Button>
                    <Button
                      type="button"
                      disabled={deletingId === position.id}
                      onClick={() => {
                        setOperationError("");
                        setPositionToDelete(position);
                      }}
                      className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-danger hover:bg-danger/10 disabled:opacity-50"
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
                </div>
                {competencyPositionId === position.id && (
                  <div id={`position-competencies-${position.id}`}>
                    <CompetencyRequirementsPanel
                      companyId={companyId}
                      resourceType="positions"
                      resourceId={position.id}
                      resourceTitle={position.title}
                      resourceNoun="پست"
                    />
                  </div>
                )}
              </li>
            ))}
          </ul>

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
          پست «{positionToDelete?.title}» به‌صورت دائمی حذف شود؟ اگر سابقهٔ
          انتساب یا وابستگی سازمانی داشته باشد، Backend حذف را رد می‌کند.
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
