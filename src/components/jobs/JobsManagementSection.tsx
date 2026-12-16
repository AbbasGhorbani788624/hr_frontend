import { Select } from "../ui/Select";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  LoaderCircle,
  Pencil,
  Plus,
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
  tableActionsClassName,
} from "../ui/tableStyles";
import { Modal } from "../ui/Modal";
import { JobForm, type JobRecord } from "./JobForm";
import {
  DebouncedSearchField,
  useDebouncedSearch,
} from "../../hooks/useDebouncedSearch";
import type { JobPayload, JobStatus } from "./jobSchema";
import { toFarsiNumber } from "../../utils/TofarsiNumber";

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

function isStatusFilter(value: string): value is StatusFilter {
  return value === "" || value === "ACTIVE" || value === "INACTIVE";
}

export function JobsManagementSection({
  companyId: _companyId,
  showCareerHierarchy = false,
  initialEditJobId,
  onOpenJobDetail,
}: {
  companyId: string;
  showCareerHierarchy?: boolean;
  initialEditJobId?: string;
  onOpenJobDetail?: (jobId: string) => void;
}) {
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
  const [page, setPage] = useState(1);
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
    if (!initialEditJobId) {
      return;
    }
    const match = jobs.find((job) => job.id === initialEditJobId);
    if (match) {
      setActiveJob(match);
      return;
    }
    let isMounted = true;
    api
      .get<{ success: true; data: JobRecord }>(
        `/company/jobs/${encodeURIComponent(initialEditJobId)}`,
      )
      .then(({ data }) => {
        if (isMounted) {
          setActiveJob(data.data);
        }
      })
      .catch(() => {
        if (isMounted) {
          setActiveJob(undefined);
        }
      });
    return () => {
      isMounted = false;
    };
  }, [initialEditJobId, jobs]);

  useEffect(() => {
    let isMounted = true;
    const params = {
      page,
      limit: pageSize,
      ...(search ? { search } : {}),
      ...(statusFilter ? { status: statusFilter } : {}),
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
  }, [loadAttempt, page, search, statusFilter]);

  const refreshJobs = () => {
    setLoadError("");
    setIsLoading(true);
    setLoadAttempt((attempt) => attempt + 1);
  };

  const saveJob = async (payload: Partial<JobPayload>) => {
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
      await api.patch(`/company/jobs/${encodeURIComponent(job.id)}`, {
        status: "INACTIVE",
      });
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
      await api.delete(`/company/jobs/${encodeURIComponent(job.id)}`);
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
        isOpen={activeJob !== undefined}
        size="lg"
        title={activeJob ? "ویرایش شغل" : "شغل جدید"}
        description={
          showCareerHierarchy
            ? "عنوان الزامی است. برای هر ترکیب «نوع شغل + سطح» یک رکورد جدا ایجاد کنید."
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
            شغلی با این شرایط پیدا نشد.
          </p>
        </div>
      ) : (
        <>
          <div className="data-table-viewport rounded-xl border border-border">
            <table className={`min-w-[76rem] ${dataTableClassName}`}>
              <thead className="border-b border-border bg-background text-xs text-text-secondary">
                <tr>
                  <th className={dataTableHeadCellClassName}>عنوان شغل</th>
                  <th className={dataTableHeadCellClassName}>وضعیت</th>
                  <th className={dataTableHeadCellClassName}>خانواده</th>
                  <th className={dataTableHeadCellClassName}>سطح</th>
                  <th className={dataTableHeadCellClassName}>شغل والد</th>
                  <th className={dataTableHeadCellClassName}>نوع استخدام</th>
                  <th className={dataTableHeadCellClassName}>حداقل سابقه</th>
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
                      {job.employmentCategory ?? "—"}
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      {job.minimumExperience == null
                        ? "—"
                        : `${toFarsiNumber(job.minimumExperience)} سال`}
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
                        {onOpenJobDetail ? (
                          <Button
                            type="button"
                            onClick={() => onOpenJobDetail(job.id)}
                            className={rowActionButtonClassName}
                          >
                            <Eye className="size-4" aria-hidden="true" />
                            جزئیات
                          </Button>
                        ) : null}
                        <Button
                          type="button"
                          onClick={() => {
                            setOperationError("");
                            setActiveJob(job);
                          }}
                          className={rowActionButtonClassName}
                        >
                          <Pencil className="size-4" aria-hidden="true" />
                          ویرایش
                        </Button>
                        {job.status === "ACTIVE" ? (
                          <Button
                            type="button"
                            disabled={deactivatingId === job.id}
                            onClick={() => {
                              setOperationError("");
                              setJobToDeactivate(job);
                            }}
                            className={rowActionButtonClassName}
                          >
                            غیرفعال
                          </Button>
                        ) : null}
                        <Button
                          type="button"
                          disabled={deletingId === job.id}
                          onClick={() => {
                            setOperationError("");
                            setJobToDelete(job);
                          }}
                          className={rowActionButtonDangerClassName}
                        >
                          {deletingId === job.id ? (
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
        isOpen={jobToDeactivate !== null}
        title="غیرفعال کردن شغل"
        description="شغل از فهرست فعال خارج می‌شود اما در سیستم باقی می‌ماند."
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
              className="h-10 rounded-xl border border-border px-4 text-sm font-medium text-text-secondary hover:bg-background disabled:opacity-50"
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
