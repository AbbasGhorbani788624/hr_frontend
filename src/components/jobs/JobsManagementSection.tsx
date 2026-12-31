import { Select } from "../ui/Select";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { LoaderCircle, Pencil, Plus, Power, Trash2 } from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { PaginationControls } from "../ui/PaginationControls";
import { TableActionButton } from "../ui/TableActionButton";
import {
  dataTableBodyCellClassName,
  dataTableClassName,
  dataTableHeadCellClassName,
  tableActionsClassName,
} from "../ui/tableStyles";
import { Modal } from "../ui/Modal";
import { JobForm, type JobRecord } from "./JobForm";
import {
  DebouncedSearchField,
  useDebouncedSearch,
} from "../../hooks/useDebouncedSearch";
import type { JobPayload, JobStatus } from "./jobSchema";
import {
  createDraftJob,
  deleteDraftJob,
  updateDraftJob,
  fetchDraftContent,
} from "../../lib/orgStructureVersionDraftApi";
import { mapSnapshotJobsToLiveRecords } from "../../lib/structureDraftMappers";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import { SearchableCompanyCatalogSelect } from "../filters/SearchableCompanyCatalogSelect";
import { SearchableListSelect } from "../ui/SearchableListSelect";

type JobsResponse = {
  success: true;
  data: JobRecord[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
};

type StatusFilter = "" | JobStatus;

const pageSize = 10;

const filterSelectClass =
  "h-10 w-full min-w-0 rounded-xl border border-border bg-input px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";

function isStatusFilter(value: string): value is StatusFilter {
  return value === "" || value === "ACTIVE" || value === "INACTIVE";
}

export function JobsManagementSection({
  companyId,
  showCareerHierarchy = false,
  draftVersionId,
  onDraftMutated,
}: {
  companyId: string;
  showCareerHierarchy?: boolean;
  draftVersionId?: string;
  onDraftMutated?: () => Promise<void>;
}) {
  const queryClient = useQueryClient();
  const draftContentQuery = useQuery({
    queryKey: ["company", companyId, "org-structure-draft-content", draftVersionId],
    enabled: Boolean(companyId && draftVersionId),
    queryFn: () => fetchDraftContent(companyId, draftVersionId!),
  });

  const [jobs, setJobs] = useState<JobRecord[]>([]);
  const [pagination, setPagination] = useState<
    JobsResponse["pagination"] | null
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
  const [jobFamilyFilterId, setJobFamilyFilterId] = useState("");
  const [parentJobFilterId, setParentJobFilterId] = useState("");
  const [page, setPage] = useState(1);

  const jobFamiliesQuery = useQuery({
    queryKey: ["company", "job-families", "list-filter", draftVersionId ?? "live"],
    enabled: !draftVersionId || Boolean(draftContentQuery.data),
    queryFn: async () => {
      if (draftVersionId && draftContentQuery.data) {
        return draftContentQuery.data.jobFamilies.map((row) => ({
          id: row.entityId,
          name: row.name,
        }));
      }
      return (
        await api.get<{
          success: true;
          data: { id: string; name: string }[];
        }>("/company/job-families")
      ).data.data;
    },
  });

  const parentJobOptionsQuery = useQuery({
    queryKey: ["company", "jobs", "parent-filter-options", draftVersionId ?? "live"],
    enabled: !draftVersionId || Boolean(draftContentQuery.data),
    queryFn: async () => {
      if (draftVersionId && draftContentQuery.data) {
        return mapSnapshotJobsToLiveRecords(draftContentQuery.data).filter(
          (row) => row.status === "ACTIVE",
        ) as JobRecord[];
      }
      return (
        await api.get<JobsResponse>("/company/jobs", {
          params: { page: 1, limit: 100, status: "ACTIVE" },
        })
      ).data.data;
    },
  });
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [activeJob, setActiveJob] = useState<JobRecord | null | undefined>(
    undefined,
  );
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [jobToDelete, setJobToDelete] = useState<JobRecord | null>(null);
  const [jobToDeactivate, setJobToDeactivate] = useState<JobRecord | null>(
    null,
  );
  const [deactivatingId, setDeactivatingId] = useState<string | null>(null);
  useEffect(() => {
    let isMounted = true;

    if (draftVersionId) {
      if (!draftContentQuery.data) {
        if (draftContentQuery.isError && isMounted) {
          setLoadError(
            getApiErrorMessage(draftContentQuery.error, "دریافت فهرست مشاغل انجام نشد."),
          );
          setIsLoading(false);
        }
        return () => {
          isMounted = false;
        };
      }
      let items = mapSnapshotJobsToLiveRecords(draftContentQuery.data) as JobRecord[];
      if (search) {
        const q = search.toLowerCase();
        items = items.filter(
          (row) =>
            row.title.toLowerCase().includes(q) ||
            (row.code ?? "").toLowerCase().includes(q),
        );
      }
      if (statusFilter) {
        items = items.filter((row) => row.status === statusFilter);
      }
      if (jobFamilyFilterId) {
        items = items.filter((row) => row.jobFamilyId === jobFamilyFilterId);
      }
      if (parentJobFilterId) {
        items = items.filter((row) => row.parentJobId === parentJobFilterId);
      }
      const total = items.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      const slice = items.slice((page - 1) * pageSize, page * pageSize);
      if (isMounted) {
        setJobs(slice);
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
      return () => {
        isMounted = false;
      };
    }

    const params = {
      page,
      limit: pageSize,
      ...(search ? { search } : {}),
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(jobFamilyFilterId ? { jobFamilyId: jobFamilyFilterId } : {}),
      ...(parentJobFilterId ? { parentJobId: parentJobFilterId } : {}),
    };

    api
      .get<JobsResponse>("/company/jobs", { params })
      .then(({ data }) => {
        if (isMounted) {
          setJobs(data.data);
          setPagination(data.pagination);
          setLoadError("");
        }
      })
      .catch((error: unknown) => {
        if (isMounted) {
          setLoadError(
            getApiErrorMessage(error, "دریافت فهرست مشاغل انجام نشد."),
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
    jobFamilyFilterId,
    parentJobFilterId,
    draftVersionId,
    draftContentQuery.data,
    draftContentQuery.isError,
    draftContentQuery.error,
  ]);

  const hasListFilters =
    Boolean(search.trim()) ||
    Boolean(statusFilter) ||
    Boolean(jobFamilyFilterId) ||
    Boolean(parentJobFilterId);

  const clearListFilters = () => {
    setSearchDraft("");
    setStatusFilter("");
    setJobFamilyFilterId("");
    setParentJobFilterId("");
    setPage(1);
    setIsLoading(true);
  };

  const refreshJobs = () => {
    setLoadError("");
    setIsLoading(true);
    setLoadAttempt((attempt) => attempt + 1);
  };

  const invalidateDraftJobs = async () => {
    await queryClient.invalidateQueries({
      queryKey: ["company", companyId, "org-structure-draft-content", draftVersionId],
    });
    await onDraftMutated?.();
  };

  const saveJob = async (payload: Partial<JobPayload>) => {
    if (draftVersionId) {
      if (activeJob) {
        toast.error(
          "ویرایش شغل در پیش‌نویس از همین فرم پشتیبانی نمی‌شود؛ شغل جدید اضافه کنید یا شغل فعلی را حذف کنید.",
        );
        return;
      }
      await createDraftJob(companyId, draftVersionId, {
        title: payload.title,
        code: payload.code ?? undefined,
        jobFamilyEntityId: payload.jobFamilyId ?? null,
        jobLevelEntityId: payload.jobLevelId ?? null,
        parentJobEntityId: payload.parentJobId ?? null,
        purpose: payload.purpose ?? null,
        supplementaryDescription: payload.supplementaryDescription ?? null,
        qualificationConditions: payload.qualificationConditions ?? null,
        status: payload.status ?? "ACTIVE",
      });
      toast.success("شغل با موفقیت ایجاد شد.");
      setOperationError("");
      setActiveJob(undefined);
      setPage(1);
      refreshJobs();
      await invalidateDraftJobs();
      return;
    }

    if (activeJob) {
      await api.patch(
        `/company/jobs/${encodeURIComponent(activeJob.id)}`,
        payload,
      );
      toast.success("شغل با موفقیت ویرایش شد.");
    } else {
      await api.post("/company/jobs", payload);
      toast.success("شغل با موفقیت ایجاد شد.");
    }

    setOperationError("");
    setActiveJob(undefined);
    setPage(1);
    refreshJobs();
  };

  const deactivateJob = async () => {
    if (!jobToDeactivate) {
      return;
    }

    const job = jobToDeactivate;
    setDeactivatingId(job.id);
    setOperationError("");

    try {
      if (draftVersionId) {
        await updateDraftJob(companyId, draftVersionId, job.id, {
          status: "INACTIVE",
        });
        await invalidateDraftJobs();
      } else {
        await api.patch(`/company/jobs/${encodeURIComponent(job.id)}`, {
          status: "INACTIVE",
        });
      }
      toast.success("شغل غیرفعال شد.");
      setJobToDeactivate(null);
      setPage(1);
      refreshJobs();
    } catch (error) {
      setOperationError(
        getApiErrorMessage(error, "غیرفعال کردن شغل انجام نشد."),
      );
    } finally {
      setDeactivatingId(null);
    }
  };

  const deleteJob = async () => {
    if (!jobToDelete) {
      return;
    }

    const job = jobToDelete;
    setDeletingId(job.id);
    setOperationError("");

    try {
      if (draftVersionId) {
        await deleteDraftJob(companyId, draftVersionId, job.id);
        await invalidateDraftJobs();
      } else {
        await api.delete(`/company/jobs/${encodeURIComponent(job.id)}`);
      }
      toast.success("شغل به‌صورت دائمی حذف شد.");
      setJobToDelete(null);
      setPage(1);
      refreshJobs();
    } catch (error) {
      setOperationError(getApiErrorMessage(error, "حذف شغل انجام نشد."));
    } finally {
      setDeletingId(null);
    }
  };

  const currentPageCount = Math.max(pagination?.totalPages ?? 1, 1);

  const jobFamilyOptions = useMemo(
    () =>
      (jobFamiliesQuery.data ?? []).map((family) => ({
        id: family.id,
        label: family.name,
      })),
    [jobFamiliesQuery.data],
  );
  const selectedJobFamilyLabel = useMemo(
    () =>
      jobFamilyOptions.find((family) => family.id === jobFamilyFilterId)?.label,
    [jobFamilyOptions, jobFamilyFilterId],
  );
  const selectedParentJobFilterLabel = useMemo(
    () =>
      (parentJobOptionsQuery.data ?? []).find(
        (job) => job.id === parentJobFilterId,
      )?.title,
    [parentJobOptionsQuery.data, parentJobFilterId],
  );

  return (
    <section className="space-y-5">
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-text-primary">مشاغل</h2>
            <p className="mt-1 text-sm leading-6 text-text-secondary">
              فهرست مشاغل شرکت را ایجاد، جست‌وجو و به‌روزرسانی کنید.
            </p>
          </div>
          <Button
            type="button"
            onClick={() => {
              setOperationError("");
              setActiveJob(null);
            }}
            className="flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90"
          >
            <Plus className="size-4" aria-hidden="true" />
            شغل جدید
          </Button>
        </div>

        <div className="mt-5 flex flex-wrap items-end gap-3">
          <DebouncedSearchField
            id="job-search"
            label="جست‌وجو"
            value={searchDraft}
            onChange={setSearchDraft}
            placeholder="عنوان یا کد شغل..."
          />
          <div className="min-w-40">
            <label
              htmlFor="job-status-filter"
              className="mb-2 block text-sm font-medium text-text-primary"
            >
              وضعیت
            </label>
            <Select
              id="job-status-filter"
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
          <div className="min-w-44">
            <label
              htmlFor="job-family-filter"
              className="mb-2 block text-sm font-medium text-text-primary"
            >
              دسته شغلی
            </label>
            <SearchableListSelect
              options={jobFamilyOptions}
              value={jobFamilyFilterId}
              selectedLabel={selectedJobFamilyLabel}
              emptyLabel="همه"
              searchPlaceholder="جستجو نام دسته…"
              className={filterSelectClass}
              onChange={(id) => {
                setJobFamilyFilterId(id);
                setPage(1);
                setIsLoading(true);
              }}
            />
          </div>
          <div className="min-w-44">
            <label
              htmlFor="job-parent-filter"
              className="mb-2 block text-sm font-medium text-text-primary"
            >
              شغل والد
            </label>
            <SearchableCompanyCatalogSelect
              kind="job"
              value={parentJobFilterId}
              selectedLabel={selectedParentJobFilterLabel}
              emptyLabel="همه"
              searchPlaceholder="جستجو نام شغل…"
              className={filterSelectClass}
              onChange={(id) => {
                setParentJobFilterId(id);
                setPage(1);
                setIsLoading(true);
              }}
            />
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
          {pagination ? (
            <span>
              {toFarsiNumber(String(jobs.length))} از{" "}
              {toFarsiNumber(String(pagination.total))} شغل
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
        isOpen={activeJob !== undefined}
        size="lg"
        title={activeJob ? "ویرایش شغل" : "شغل جدید"}
        description={
          showCareerHierarchy
            ? "عنوان الزامی است. برای هر ترکیب «دسته شغلی + سطح» یک رکورد جدا ایجاد کنید."
            : "عنوان الزامی است."
        }
        onClose={() => setActiveJob(undefined)}
      >
        {activeJob !== undefined ? (
          <JobForm
            key={activeJob?.id ?? "new-job"}
            job={activeJob ?? undefined}
            showCareerHierarchy={showCareerHierarchy}
            inModal
            onCancel={() => setActiveJob(undefined)}
            onSubmit={saveJob}
          />
        ) : null}
      </Modal>

      {isLoading ? (
        <div
          className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-surface p-8 text-sm text-text-secondary"
          role="status"
        >
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          در حال دریافت مشاغل...
        </div>
      ) : jobs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center">
          <p className="text-sm font-semibold text-text-primary">
            {hasListFilters
              ? "شغلی با این جستجو و فیلترها پیدا نشد"
              : "هنوز شغلی ثبت نشده است"}
          </p>
          {hasListFilters ? (
            <Button
              type="button"
              onClick={clearListFilters}
              className="mt-4 inline-flex h-10 items-center justify-center rounded-xl border border-border bg-input px-4 text-sm font-semibold"
            >
              پاک کردن فیلترها
            </Button>
          ) : null}
        </div>
      ) : (
        <>
          <div className="data-table-viewport rounded-xl border border-border">
            <table className={`min-w-[76rem] ${dataTableClassName}`}>
              <thead className="border-b border-border bg-table-header text-xs text-text-secondary">
                <tr>
                  <th className={dataTableHeadCellClassName}>کد</th>
                  <th className={dataTableHeadCellClassName}>عنوان شغل</th>
                  <th className={dataTableHeadCellClassName}>وضعیت</th>
                  <th className={dataTableHeadCellClassName}>دسته شغلی</th>
                  <th className={dataTableHeadCellClassName}>سطح</th>
                  <th className={dataTableHeadCellClassName}>شغل والد</th>
                  <th className={dataTableHeadCellClassName}>شرح و هدف</th>
                  <th className={dataTableHeadCellClassName}>عملیات</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((job) => (
                  <tr
                    key={job.id}
                    className="border-b border-border last:border-b-0"
                  >
                    <td className={dataTableBodyCellClassName}>
                      <span
                        dir="ltr"
                        className="block truncate font-mono text-xs text-text-secondary"
                        title={job.code ?? ""}
                      >
                        {job.code ?? "—"}
                      </span>
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      <span className="block truncate" title={job.title}>
                        {job.title}
                      </span>
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          job.status === "ACTIVE"
                            ? "bg-success/10 text-success"
                            : "bg-background text-text-secondary"
                        }`}
                      >
                        {job.status === "ACTIVE" ? "فعال" : "غیرفعال"}
                      </span>
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      {job.jobFamily?.name ?? "—"}
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      {job.jobLevel?.name ?? "—"}
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      {showCareerHierarchy
                        ? "—"
                        : (job.parentJob?.title ?? "—")}
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      <span
                        className="block truncate"
                        title={
                          [job.purpose, job.supplementaryDescription]
                            .filter(Boolean)
                            .join("\n\n") || ""
                        }
                      >
                        {job.purpose || job.supplementaryDescription || "—"}
                      </span>
                    </td>
                    <td
                      className={`${dataTableBodyCellClassName} table-actions-cell`}
                    >
                      <div className={tableActionsClassName}>
                        <TableActionButton
                          icon={Pencil}
                          label="ویرایش شغل"
                          tone="primary"
                          onClick={() => {
                            setOperationError("");
                            setActiveJob(job);
                          }}
                        />
                        {job.status === "ACTIVE" ? (
                          <TableActionButton
                            icon={Power}
                            label="غیرفعال‌سازی شغل"
                            tone="warning"
                            disabled={deactivatingId === job.id}
                            onClick={() => {
                              setOperationError("");
                              setJobToDeactivate(job);
                            }}
                          />
                        ) : null}
                        <TableActionButton
                          icon={deletingId === job.id ? LoaderCircle : Trash2}
                          label="حذف دائمی شغل"
                          tone="danger"
                          disabled={deletingId === job.id}
                          onClick={() => {
                            setOperationError("");
                            setJobToDelete(job);
                          }}
                          className={deletingId === job.id ? "[&_svg]:animate-spin" : ""}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3">
            <p className="text-sm text-text-secondary">
              {toFarsiNumber(pagination?.total ?? jobs.length)} شغل — صفحه{" "}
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
        isOpen={jobToDeactivate !== null}
        title="غیرفعال کردن شغل"
        description="شغل از فهرست فعال خارج می‌شود؛ رکورد حذف نمی‌شود و برای تاریخچه و گزارش در سیستم می‌ماند."
        onClose={() => {
          setJobToDeactivate(null);
          setOperationError("");
        }}
        closeDisabled={deactivatingId !== null}
        footer={
          <>
            <Button
              type="button"
              onClick={() => {
                setJobToDeactivate(null);
                setOperationError("");
              }}
              disabled={deactivatingId !== null}
              className="h-10 rounded-xl border border-border px-4 text-sm font-medium text-text-secondary"
            >
              انصراف
            </Button>
            <Button
              type="button"
              onClick={() => void deactivateJob()}
              disabled={!jobToDeactivate || deactivatingId !== null}
              className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white"
            >
              {deactivatingId !== null ? "در حال ثبت…" : "تأیید غیرفعال"}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-6 text-text-secondary">
          شغل «{jobToDeactivate?.title}» غیرفعال شود؟ اگر انتساب کارمند یا
          وابستگی فعال داشته باشد، غیرفعال‌سازی رد می‌شود.
        </p>
        {operationError && jobToDeactivate ? (
          <p className="mt-3 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
            {operationError}
          </p>
        ) : null}
      </Modal>
      <Modal
        isOpen={jobToDelete !== null}
        title="حذف دائمی شغل"
        description="این عملیات قابل بازگشت نیست."
        onClose={() => {
          setJobToDelete(null);
          setOperationError("");
        }}
        closeDisabled={deletingId !== null}
        footer={
          <>
            <Button
              type="button"
              onClick={() => {
                setJobToDelete(null);
                setOperationError("");
              }}
              disabled={deletingId !== null}
              className="h-10 rounded-xl border border-border px-4 text-sm font-medium text-text-secondary hover:bg-surface-hover disabled:opacity-50"
            >
              انصراف
            </Button>
            <Button
              type="button"
              onClick={() => void deleteJob()}
              disabled={!jobToDelete || deletingId !== null}
              className="h-10 rounded-xl bg-danger px-4 text-sm font-semibold text-white hover:bg-danger/90 disabled:opacity-50"
            >
              {deletingId !== null ? "در حال حذف..." : "حذف دائمی"}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-6 text-text-secondary">
          شغل «{jobToDelete?.title}» برای همیشه حذف شود؟ ارتباط‌های پست–شغل،
          شایستگی و شغل‌های فرزند بدون انتساب کارمند به‌صورت خودکار پاک می‌شوند.
          انتساب کارمند مانع حذف است؛ در آن صورت از «غیرفعال» استفاده کنید.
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
