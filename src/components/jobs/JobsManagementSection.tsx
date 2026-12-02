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
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Modal } from "../ui/Modal";
import { JobForm, type JobRecord } from "./JobForm";
import { CompetencyRequirementsPanel } from "../competency-requirements/CompetencyRequirementsPanel";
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

export function JobsManagementSection({ companyId }: { companyId: string }) {
  const [jobs, setJobs] = useState<JobRecord[]>([]);
  const [pagination, setPagination] =
    useState<JobsResponse["pagination"] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [operationError, setOperationError] = useState("");
  const [searchDraft, setSearchDraft] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("");
  const [page, setPage] = useState(1);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [activeJob, setActiveJob] = useState<JobRecord | null | undefined>(
    undefined,
  );
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [jobToDelete, setJobToDelete] = useState<JobRecord | null>(null);
  const [competencyJobId, setCompetencyJobId] = useState<string | null>(null);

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
          setLoadError(getApiErrorMessage(error, "دریافت فهرست مشاغل انجام نشد."));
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

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextSearch = searchDraft.trim();
    if (nextSearch === search && page === 1) {
      refreshJobs();
      return;
    }

    setPage(1);
    setSearch(nextSearch);
    setIsLoading(true);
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
      setOperationError(
        getApiErrorMessage(error, "حذف شغل انجام نشد."),
      );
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

        <form
          className="mt-5 flex flex-wrap items-end gap-3"
          onSubmit={submitSearch}
        >
          <div className="relative min-w-56 flex-1 sm:max-w-md">
            <label
              htmlFor="job-search"
              className="mb-2 block text-sm font-medium text-text-primary"
            >
              جست‌وجو
            </label>
            <Search
              className="pointer-events-none absolute right-3 top-[2.65rem] size-4 text-text-secondary"
              aria-hidden="true"
            />
            <Input
              id="job-search"
              value={searchDraft}
              onChange={(event) => setSearchDraft(event.currentTarget.value)}
              placeholder="عنوان یا کد شغل..."
              className="h-10 w-full rounded-xl border border-border bg-background py-2 pl-3 pr-9 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
          </div>
          <div className="min-w-40">
            <label
              htmlFor="job-status-filter"
              className="mb-2 block text-sm font-medium text-text-primary"
            >
              وضعیت
            </label>
            <select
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

      {activeJob !== undefined && (
        <JobForm
          key={activeJob?.id ?? "new-job"}
          job={activeJob ?? undefined}
          onCancel={() => setActiveJob(undefined)}
          onSubmit={saveJob}
        />
      )}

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
          <ul className="space-y-3">
            {jobs.map((job) => (
              <li
                key={job.id}
                className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="break-words text-base font-bold text-text-primary">
                        {job.title}
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          job.status === "ACTIVE"
                            ? "bg-success/10 text-success"
                            : "bg-background text-text-secondary"
                        }`}
                      >
                        {job.status === "ACTIVE" ? "فعال" : "غیرفعال"}
                      </span>
                      {job.code && (
                        <span className="rounded-full bg-background px-2.5 py-1 text-xs text-text-secondary">
                          کد: <bdi>{toFarsiNumber(job.code)}</bdi>
                        </span>
                      )}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2 text-xs text-text-secondary">
                      {job.parentJob && (
                        <span className="rounded-lg border border-border px-2 py-1">
                          والد: {job.parentJob.title}
                        </span>
                      )}
                      {job.jobFamily && (
                        <span className="rounded-lg border border-border px-2 py-1">
                          خانواده: {job.jobFamily.name}
                        </span>
                      )}
                      {job.jobLevel && (
                        <span className="rounded-lg border border-border px-2 py-1">
                          سطح: {job.jobLevel.name}
                        </span>
                      )}
                      {job.employmentCategory && (
                        <span className="rounded-lg border border-border px-2 py-1">
                          {job.employmentCategory}
                        </span>
                      )}
                      {job.minimumExperience != null && (
                        <span className="rounded-lg border border-border px-2 py-1">
                          حداقل سابقه: {toFarsiNumber(job.minimumExperience)} سال
                        </span>
                      )}
                    </div>
                    {job.description && (
                      <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-text-secondary">
                        {job.description}
                      </p>
                    )}
                    {job.purpose && (
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-text-secondary">
                        <span className="font-medium text-text-primary">
                          هدف شغل:{" "}
                        </span>
                        {job.purpose}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <Button
                      type="button"
                      aria-expanded={competencyJobId === job.id}
                      aria-controls={`job-competencies-${job.id}`}
                      onClick={() => {
                        setCompetencyJobId((current) =>
                          current === job.id ? null : job.id,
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
                        setActiveJob(job);
                      }}
                      className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-text-secondary hover:bg-background"
                    >
                      <Pencil className="size-4" aria-hidden="true" />
                      ویرایش
                    </Button>
                    <Button
                      type="button"
                      disabled={deletingId === job.id}
                      onClick={() => {
                        setOperationError("");
                        setJobToDelete(job);
                      }}
                      className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-danger hover:bg-danger/10 disabled:opacity-50"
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
                </div>
                {competencyJobId === job.id && (
                  <div id={`job-competencies-${job.id}`}>
                    <CompetencyRequirementsPanel
                      companyId={companyId}
                      resourceType="jobs"
                      resourceId={job.id}
                      resourceTitle={job.title}
                      resourceNoun="شغل"
                    />
                  </div>
                )}
              </li>
            ))}
          </ul>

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
          شغل «{jobToDelete?.title}» به‌صورت دائمی حذف شود؟ اگر سابقهٔ انتساب،
          تحلیل یا وابستگی داشته باشد، Backend حذف را رد می‌کند.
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
