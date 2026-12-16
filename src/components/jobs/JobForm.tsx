import { Textarea } from "../ui/Textarea";
import { Select } from "../ui/Select";
import { useEffect, useState, type FormEvent } from "react";
import * as yup from "yup";
import { LoaderCircle, Save, X } from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { PersianNumberInput } from "../ui/PersianNumberInput";
import { jobSchema, type JobFormValues, type JobPayload } from "./jobSchema";

type JobReference = {
  id: string;
  parentJobId: string | null;
  title: string;
  code: string | null;
  status: "ACTIVE" | "INACTIVE";
};

type JobPageResponse = {
  success: true;
  data: JobReference[];
  pagination: {
    totalPages: number;
  };
};

export type JobRecord = JobReference & {
  companyId: string;
  jobFamilyId: string | null;
  jobLevelId: string | null;
  purpose?: string | null;
  supplementaryDescription?: string | null;
  employmentCategory: string | null;
  minimumExperience: number | null;
  jobFamily: { id: string; name: string; code: string | null } | null;
  jobLevel: {
    id: string;
    name: string;
    code: string | null;
    rank: number | null;
  } | null;
  parentJob: { id: string; title: string; code: string | null } | null;
};

type FieldErrors = Record<string, string | undefined>;

const inputClassName =
  "h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15";

const emptyValues: JobFormValues = {
  title: "",
  purpose: "",
  supplementaryDescription: "",
  employmentCategory: "",
  minimumExperience: "",
  parentJobId: "",
  jobFamilyId: "",
  jobLevelId: "",
  status: "ACTIVE",
};

function optionalText(value: string) {
  const trimmed = value.trim();
  return trimmed || null;
}

function toFormValues(job?: JobRecord): JobFormValues {
  if (!job) {
    return emptyValues;
  }

  return {
    title: job.title,
    purpose: job.purpose ?? "",
    supplementaryDescription: job.supplementaryDescription ?? "",
    employmentCategory: job.employmentCategory ?? "",
    minimumExperience:
      job.minimumExperience == null ? "" : String(job.minimumExperience),
    parentJobId: job.parentJobId ?? "",
    jobFamilyId: job.jobFamilyId ?? "",
    jobLevelId: job.jobLevelId ?? "",
    status: job.status,
  };
}

function getDescendantIds(jobId: string, jobs: JobReference[]) {
  const descendants = new Set<string>();
  const addChildren = (parentId: string) => {
    for (const job of jobs) {
      if (job.parentJobId === parentId && !descendants.has(job.id)) {
        descendants.add(job.id);
        addChildren(job.id);
      }
    }
  };
  addChildren(jobId);
  return descendants;
}

function hasActiveParentChain(job: JobReference, jobs: JobReference[]) {
  const jobsById = new Map(jobs.map((item) => [item.id, item]));
  const visited = new Set<string>();
  let current: JobReference | undefined = job;

  while (current) {
    if (current.status !== "ACTIVE" || visited.has(current.id)) {
      return false;
    }

    visited.add(current.id);
    if (!current.parentJobId) {
      return true;
    }

    current = jobsById.get(current.parentJobId);
  }

  return false;
}

async function loadCompanyJobs() {
  const endpoint = "/company/jobs";
  const firstPage = await api.get<JobPageResponse>(endpoint, {
    params: { page: 1, limit: 100 },
  });
  const allJobs = [...firstPage.data.data];
  const totalPages = firstPage.data.pagination.totalPages;

  if (totalPages > 1) {
    const remainingPages = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, index) =>
        api.get<JobPageResponse>(endpoint, {
          params: { page: index + 2, limit: 100 },
        }),
      ),
    );
    for (const response of remainingPages) {
      allJobs.push(...response.data.data);
    }
  }

  return allJobs;
}

function toPayload(values: JobFormValues): JobPayload {
  const experience = values.minimumExperience.trim();
  return {
    title: values.title.trim(),
    purpose: optionalText(values.purpose),
    supplementaryDescription: optionalText(values.supplementaryDescription),
    employmentCategory: optionalText(values.employmentCategory),
    minimumExperience: experience ? Number(experience) : null,
    parentJobId: values.parentJobId || null,
    jobFamilyId: values.jobFamilyId || null,
    jobLevelId: values.jobLevelId || null,
    status: values.status,
  };
}

function changedFields(
  original: JobFormValues,
  next: JobFormValues,
): Partial<JobPayload> {
  const previousPayload = toPayload(original);
  const nextPayload = toPayload(next);
  const patch: Partial<JobPayload> = {};

  if (previousPayload.title !== nextPayload.title) {
    patch.title = nextPayload.title;
  }
  if (previousPayload.purpose !== nextPayload.purpose) {
    patch.purpose = nextPayload.purpose;
  }
  if (
    previousPayload.supplementaryDescription !==
    nextPayload.supplementaryDescription
  ) {
    patch.supplementaryDescription = nextPayload.supplementaryDescription;
  }
  if (previousPayload.employmentCategory !== nextPayload.employmentCategory) {
    patch.employmentCategory = nextPayload.employmentCategory;
  }
  if (previousPayload.minimumExperience !== nextPayload.minimumExperience) {
    patch.minimumExperience = nextPayload.minimumExperience;
  }
  if (previousPayload.parentJobId !== nextPayload.parentJobId) {
    patch.parentJobId = nextPayload.parentJobId;
  }
  if (previousPayload.jobFamilyId !== nextPayload.jobFamilyId) {
    patch.jobFamilyId = nextPayload.jobFamilyId;
  }
  if (previousPayload.jobLevelId !== nextPayload.jobLevelId) {
    patch.jobLevelId = nextPayload.jobLevelId;
  }
  if (previousPayload.status !== nextPayload.status) {
    patch.status = nextPayload.status;
  }

  return patch;
}

export function JobForm({
  job,
  showCareerHierarchy = false,
  inModal = false,
  onCancel,
  onSubmit,
}: {
  job?: JobRecord;
  showCareerHierarchy?: boolean;
  inModal?: boolean;
  onCancel: () => void;
  onSubmit: (payload: Partial<JobPayload>) => Promise<void>;
}) {
  const [values, setValues] = useState(() => toFormValues(job));
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [requestError, setRequestError] = useState("");
  const [parentJobs, setParentJobs] = useState<JobReference[]>([]);
  const [jobFamilies, setJobFamilies] = useState<{ id: string; name: string }[]>([]);
  const [jobLevels, setJobLevels] = useState<{ id: string; name: string; rank: number }[]>(
    [],
  );
  const [isLoadingParents, setIsLoadingParents] = useState(true);
  const [parentLoadError, setParentLoadError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let isMounted = true;
    setIsLoadingParents(true);

    const finish = () => {
      if (isMounted) {
        setIsLoadingParents(false);
      }
    };

    if (!showCareerHierarchy) {
      loadCompanyJobs()
        .then((jobs) => {
          if (isMounted) {
            setParentJobs(jobs);
            setParentLoadError("");
          }
        })
        .catch((error: unknown) => {
          if (isMounted) {
            setParentLoadError(
              getApiErrorMessage(error, "فهرست مشاغل والد دریافت نشد."),
            );
          }
        })
        .finally(finish);
    } else {
      Promise.all([
        api.get<{ success: true; data: { id: string; name: string }[] }>(
          "/company/job-families",
        ),
        api.get<{
          success: true;
          data: { id: string; name: string; rank: number }[];
        }>("/company/job-levels"),
      ])
        .then(([familiesRes, levelsRes]) => {
          if (isMounted) {
            setJobFamilies(familiesRes.data.data);
            setJobLevels(levelsRes.data.data);
            setParentLoadError("");
          }
        })
        .catch((error: unknown) => {
          if (isMounted) {
            setParentLoadError(
              getApiErrorMessage(error, "فهرست نوع شغل یا سطوح دریافت نشد."),
            );
          }
        })
        .finally(finish);
    }

    return () => {
      isMounted = false;
    };
  }, [showCareerHierarchy, job?.id]);

  const updateValue = (field: keyof JobFormValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    setRequestError("");
  };

  const descendants = job
    ? getDescendantIds(job.id, parentJobs)
    : new Set<string>();
  const parentCandidates = parentJobs.filter(
    (candidate) =>
      candidate.status === "ACTIVE" &&
      candidate.id !== job?.id &&
      !descendants.has(candidate.id) &&
      hasActiveParentChain(candidate, parentJobs),
  );
  const parentOptions = [...parentCandidates];
  if (
    job?.parentJob &&
    !parentOptions.some(({ id }) => id === job.parentJob?.id)
  ) {
    parentOptions.push({
      ...job.parentJob,
      parentJobId: null,
      status: "INACTIVE",
    });
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFieldErrors({});
    setRequestError("");
    setIsSaving(true);

    try {
      await jobSchema.validate(values, { abortEarly: false });
      const payload = job
        ? changedFields(toFormValues(job), values)
        : toPayload(values);

      if (Object.keys(payload).length === 0) {
        setRequestError("تغییری برای ذخیره انجام نشده است.");
        return;
      }

      await onSubmit(payload);
    } catch (error) {
      if (error instanceof yup.ValidationError) {
        const nextErrors: FieldErrors = {};
        for (const validationError of error.inner) {
          if (validationError.path && !nextErrors[validationError.path]) {
            nextErrors[validationError.path] = validationError.message;
          }
        }
        setFieldErrors(nextErrors);
      } else {
        setRequestError(getApiErrorMessage(error, "ذخیره شغل انجام نشد."));
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form
      className={
        inModal
          ? "space-y-4"
          : "space-y-4 rounded-2xl border border-primary/20 bg-primary-light/20 p-5"
      }
      onSubmit={handleSubmit}
      noValidate
    >
      {!inModal ? (
        <div>
          <h3 className="text-base font-bold text-text-primary">
            {job ? "ویرایش شغل" : "شغل جدید"}
          </h3>
          <p className="mt-1 text-sm leading-6 text-text-secondary">
            عنوان الزامی است.
            {showCareerHierarchy
              ? " برای هر ترکیب «نوع شغل + سطح» یک رکورد جدا ایجاد کنید."
              : " روابط خانواده و سطح شغلی از این فرم تغییر نمی‌کنند."}
          </p>
        </div>
      ) : null}

      {parentLoadError && (
        <p
          className="rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm leading-6 text-text-secondary"
          role="status"
        >
          فهرست {showCareerHierarchy ? "نوع شغل یا سطوح" : "شغل‌های والد"} دریافت
          نشد؛ ایجاد یا ویرایش شغل بدون آن فیلدها ممکن است. {parentLoadError}
        </p>
      )}

      <fieldset className="space-y-4 rounded-xl border border-border bg-surface/80 p-4">
        <legend className="px-1 text-sm font-bold text-text-primary">اطلاعات اصلی</legend>
        <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label
            htmlFor="job-title"
            className="mb-2 block text-sm font-medium text-text-primary"
          >
            عنوان شغل *
          </label>
          <Input
            id="job-title"
            value={values.title}
            maxLength={150}
            onChange={(event) => updateValue("title", event.currentTarget.value)}
            aria-invalid={Boolean(fieldErrors.title)}
            className={`${inputClassName} ${
              fieldErrors.title ? "border-danger focus:border-danger" : ""
            }`}
          />
          {fieldErrors.title && (
            <p className="mt-1.5 text-xs text-danger" role="alert">
              {fieldErrors.title}
            </p>
          )}
        </div>
        {showCareerHierarchy ? (
          <>
            <div>
              <label className="mb-2 block text-sm font-medium text-text-primary">
                نوع شغل (خانواده)
              </label>
              <Select
                value={values.jobFamilyId}
                onChange={(event) =>
                  updateValue("jobFamilyId", event.currentTarget.value)
                }
                disabled={isLoadingParents || Boolean(parentLoadError)}
                className={`${inputClassName} disabled:cursor-not-allowed disabled:opacity-60`}
              >
                <option value="">انتخاب نوع شغل…</option>
                {jobFamilies.map((family) => (
                  <option key={family.id} value={family.id}>
                    {family.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-text-primary">
                سطح (هم‌رده — افقی)
              </label>
              <Select
                value={values.jobLevelId}
                onChange={(event) =>
                  updateValue("jobLevelId", event.currentTarget.value)
                }
                disabled={isLoadingParents || Boolean(parentLoadError)}
                className={`${inputClassName} disabled:cursor-not-allowed disabled:opacity-60`}
              >
                <option value="">انتخاب سطح…</option>
                {jobLevels.map((level) => (
                  <option key={level.id} value={level.id}>
                    {level.name}
                  </option>
                ))}
              </Select>
              <p className="mt-1.5 text-xs leading-5 text-text-secondary">
                سطح‌ها هم‌رده‌اند؛ برای هر ترکیب نوع + سطح یک شغل جدا ثبت کنید.
              </p>
            </div>
          </>
        ) : (
          <div>
            <label
              htmlFor="job-parent"
              className="mb-2 block text-sm font-medium text-text-primary"
            >
              شغل والد
            </label>
            <Select
              id="job-parent"
              value={values.parentJobId}
              onChange={(event) =>
                updateValue("parentJobId", event.currentTarget.value)
              }
              disabled={isLoadingParents || Boolean(parentLoadError)}
              aria-invalid={Boolean(fieldErrors.parentJobId)}
              className={`${inputClassName} disabled:cursor-not-allowed disabled:opacity-60`}
            >
              <option value="">بدون والد</option>
              {parentOptions.map((parent) => (
                <option key={parent.id} value={parent.id}>
                  {parent.title}
                </option>
              ))}
            </Select>
            {fieldErrors.parentJobId && (
              <p className="mt-1.5 text-xs text-danger" role="alert">
                {fieldErrors.parentJobId}
              </p>
            )}
          </div>
        )}
        <div>
          <label
            htmlFor="job-employment-category"
            className="mb-2 block text-sm font-medium text-text-primary"
          >
            دسته استخدامی
          </label>
          <Input
            id="job-employment-category"
            value={values.employmentCategory}
            maxLength={100}
            onChange={(event) =>
              updateValue("employmentCategory", event.currentTarget.value)
            }
            aria-invalid={Boolean(fieldErrors.employmentCategory)}
            className={inputClassName}
          />
          {fieldErrors.employmentCategory && (
            <p className="mt-1.5 text-xs text-danger" role="alert">
              {fieldErrors.employmentCategory}
            </p>
          )}
        </div>
        <div>
          <label
            htmlFor="job-minimum-experience"
            className="mb-2 block text-sm font-medium text-text-primary"
          >
            حداقل سابقه (سال)
          </label>
          <PersianNumberInput
            id="job-minimum-experience"
            value={values.minimumExperience}
            onValueChange={(value) =>
              updateValue("minimumExperience", value)
            }
            aria-invalid={Boolean(fieldErrors.minimumExperience)}
            className={inputClassName}
          />
          {fieldErrors.minimumExperience && (
            <p className="mt-1.5 text-xs text-danger" role="alert">
              {fieldErrors.minimumExperience}
            </p>
          )}
        </div>
        <div>
          <label
            htmlFor="job-status"
            className="mb-2 block text-sm font-medium text-text-primary"
          >
            وضعیت
          </label>
          <Select
            id="job-status"
            value={values.status}
            onChange={(event) => updateValue("status", event.currentTarget.value)}
            className={inputClassName}
          >
            <option value="ACTIVE">فعال</option>
            <option value="INACTIVE">غیرفعال</option>
          </Select>
        </div>
        <div className="md:col-span-2">
          <label
            htmlFor="job-purpose"
            className="mb-2 block text-sm font-medium text-text-primary"
          >
            هدف شغل
          </label>
         
          <Textarea
            id="job-purpose"
            value={values.purpose}
            maxLength={5000}
            onChange={(event) =>
              updateValue("purpose", event.currentTarget.value)
            }
            aria-invalid={Boolean(fieldErrors.purpose)}
            className={`${inputClassName} min-h-24 h-auto py-2.5`}
            placeholder="هدف وجودی این شغل در سازمان"
          />
          {fieldErrors.purpose && (
            <p className="mt-1.5 text-xs text-danger" role="alert">
              {fieldErrors.purpose}
            </p>
          )}
        </div>
        <div className="md:col-span-2">
          <label
            htmlFor="job-supplementary"
            className="mb-2 block text-sm font-medium text-text-primary"
          >
            شرح تکمیلی / وظایف
          </label>
          <Textarea
            id="job-supplementary"
            value={values.supplementaryDescription}
            maxLength={10000}
            onChange={(event) =>
              updateValue("supplementaryDescription", event.currentTarget.value)
            }
            aria-invalid={Boolean(fieldErrors.supplementaryDescription)}
            className={`${inputClassName} min-h-24 h-auto py-2.5`}
          />
          {fieldErrors.supplementaryDescription && (
            <p className="mt-1.5 text-xs text-danger" role="alert">
              {fieldErrors.supplementaryDescription}
            </p>
          )}
        </div>
        </div>
      </fieldset>

      {requestError && (
        <p
          className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm leading-6 text-danger"
          role="alert"
        >
          {requestError}
        </p>
      )}

      <div className="flex flex-wrap justify-end gap-2">
        <Button
          type="button"
          disabled={isSaving}
          onClick={onCancel}
          className="flex h-10 items-center gap-2 rounded-xl border border-border px-4 text-sm font-medium text-text-secondary hover:bg-background disabled:opacity-60"
        >
          <X className="size-4" aria-hidden="true" />
          انصراف
        </Button>
        <Button
          type="submit"
          disabled={isSaving}
          className="flex h-10 min-w-32 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSaving ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="size-4" aria-hidden="true" />
          )}
          {isSaving ? "در حال ذخیره..." : "ذخیره"}
        </Button>
      </div>
    </form>
  );
}
