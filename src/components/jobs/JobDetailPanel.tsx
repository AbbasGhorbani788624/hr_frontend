import { useQuery } from "@tanstack/react-query";
import { LoaderCircle, Pencil } from "lucide-react";
import type { JobRecord } from "./JobForm";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";

export function JobDetailPanel({
  companyId,
  jobId,
  onRequestEdit,
}: {
  companyId: string;
  jobId: string;
  onRequestEdit?: (jobId: string) => void;
}) {
  const jobQuery = useQuery({
    queryKey: ["company", companyId, "job", jobId],
    enabled: Boolean(companyId && jobId),
    queryFn: async () => {
      const res = await api.get<{ success: true; data: JobRecord }>(
        `/company/jobs/${encodeURIComponent(jobId)}`,
      );
      return res.data.data;
    },
  });

  const job = jobQuery.data;

  if (jobQuery.isLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-text-secondary">
        <LoaderCircle className="size-4 animate-spin" />
        در حال بارگذاری جزئیات شغل…
      </div>
    );
  }

  if (jobQuery.isError) {
    return (
      <p className="text-sm text-danger" role="alert">
        {getApiErrorMessage(jobQuery.error, "شغل پیدا نشد.")}
      </p>
    );
  }

  if (!job) {
    return null;
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-text-primary">{job.title}</h3>
            <span
              className={`mt-2 inline-block rounded-full px-2.5 py-1 text-xs font-medium ${
                job.status === "ACTIVE"
                  ? "bg-success/10 text-success"
                  : "bg-background text-text-secondary"
              }`}
            >
              {job.status === "ACTIVE" ? "فعال" : "غیرفعال"}
            </span>
          </div>
          {onRequestEdit ? (
            <Button
              type="button"
              onClick={() => onRequestEdit(job.id)}
              className="flex h-9 items-center gap-1 rounded-lg border border-border px-3 text-sm"
            >
              <Pencil className="size-4" />
              ویرایش
            </Button>
          ) : null}
        </div>

        <dl className="mt-4 grid gap-3 text-sm md:grid-cols-2">
          <div>
            <dt className="text-text-secondary">کد شغل</dt>
            <dd className="font-medium text-text-primary">
              {job.code ? (
                <bdi dir="ltr" className="font-mono text-sm">
                  {job.code}
                </bdi>
              ) : (
                "—"
              )}
            </dd>
          </div>
          {job.jobFamily ? (
            <div>
              <dt className="text-text-secondary">دسته شغلی</dt>
              <dd className="font-medium text-text-primary">{job.jobFamily.name}</dd>
            </div>
          ) : null}
          {job.jobLevel ? (
            <div>
              <dt className="text-text-secondary">سطح</dt>
              <dd className="font-medium text-text-primary">{job.jobLevel.name}</dd>
            </div>
          ) : null}
        </dl>

        {job.purpose ? (
          <div className="mt-4">
            <h4 className="text-sm font-semibold text-text-primary">هدف شغل</h4>
            <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-text-secondary">
              {job.purpose}
            </p>
          </div>
        ) : null}

        {job.supplementaryDescription ? (
          <div className="mt-4">
            <h4 className="text-sm font-semibold text-text-primary">شرح تکمیلی</h4>
            <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-text-secondary">
              {job.supplementaryDescription}
            </p>
          </div>
        ) : null}

        {job.qualificationConditions ? (
          <div className="mt-4">
            <h4 className="text-sm font-semibold text-text-primary">شرایط احراز</h4>
            <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-text-secondary">
              {job.qualificationConditions}
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}