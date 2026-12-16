import { Input } from "../ui/Input";
import { Textarea } from "../ui/Textarea";
import { Select } from "../ui/Select";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { fetchAllowedTargetJobIds } from "../../lib/jobCareerPathFetch";
import { LoaderCircle, Save, X } from "lucide-react";
import * as yup from "yup";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import { PersianDatePicker } from "../ui/PersianDatePicker";
import {
  jobProficiencyLevels,
  type JobAssignment,
  type JobChangeResponse,
  type JobOption,
  type JobProficiencyLevel,
} from "./jobProfileSchema";
import { formatPersianDate } from "./profileTableUtils";

const fieldClassName =
  "mt-2 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60";

const proficiencyLabels: Record<JobProficiencyLevel, string> = {
  BEGINNER: "مبتدی",
  BASIC: "پایه",
  INTERMEDIATE: "متوسط",
  ADVANCED: "پیشرفته",
  EXPERT: "متخصص",
};

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

const jobChangeSchema = yup.object({
  newJobId: yup.string().required("شغل مقصد را انتخاب کنید."),
  effectiveDate: yup
    .string()
    .required("تاریخ مؤثر تغییر الزامی است.")
    .test(
      "after-start",
      "تاریخ مؤثر باید بعد از تاریخ شروع این سابقه باشد.",
      function (value) {
        const startDate = this.options.context?.startDate as string | undefined;
        if (!value || !startDate) return true;
        return value > startDate;
      },
    ),
  isPrimary: yup.boolean().required(),
  proficiencyLevel: yup
    .mixed<JobProficiencyLevel | "">()
    .oneOf(["", ...jobProficiencyLevels], "سطح تسلط معتبر نیست."),
  description: yup.string().max(10000, "توضیحات حداکثر ۱۰۰۰۰ نویسه باشد."),
  confirmed: yup
    .boolean()
    .oneOf([true], "برای ثبت تغییر شغل، تأیید نهایی را علامت بزنید."),
});

type FormValues = {
  newJobId: string;
  effectiveDate: string;
  isPrimary: boolean;
  proficiencyLevel: JobProficiencyLevel | "";
  description: string;
  confirmed: boolean;
};

export function JobChangeForm({
  open,
  assignment,
  availableJobs,
  onClose,
  onCompleted,
}: {
  open: boolean;
  assignment: JobAssignment;
  availableJobs: JobOption[];
  onClose: () => void;
  onCompleted: (result: JobChangeResponse["data"]) => void;
}) {
  const [allowedTargetIds, setAllowedTargetIds] = useState<Set<string> | null>(
    null,
  );
  const [pathsLoadError, setPathsLoadError] = useState("");

  useEffect(() => {
    if (!open) {
      return;
    }
    let active = true;
    setPathsLoadError("");
    setAllowedTargetIds(null);
    void fetchAllowedTargetJobIds(assignment.jobId)
      .then((ids) => {
        if (active) setAllowedTargetIds(ids);
      })
      .catch((error) => {
        if (active) {
          setPathsLoadError(
            getApiErrorMessage(error, "فهرست مسیرهای مجاز دریافت نشد."),
          );
          setAllowedTargetIds(new Set());
        }
      });
    return () => {
      active = false;
    };
  }, [assignment.jobId, open]);

  const jobOptions = useMemo(() => {
    const base = availableJobs.filter((job) => job.id !== assignment.jobId);
    if (!allowedTargetIds) {
      return base;
    }
    return base.filter((job) => allowedTargetIds.has(job.id));
  }, [allowedTargetIds, assignment.jobId, availableJobs]);
  const [values, setValues] = useState<FormValues>(() => ({
    newJobId: "",
    effectiveDate: todayIso(),
    isPrimary: assignment.isPrimary,
    proficiencyLevel: assignment.proficiencyLevel ?? "",
    description: "",
    confirmed: false,
  }));
  const [errors, setErrors] = useState<Partial<Record<keyof FormValues, string>>>(
    {},
  );
  const [requestError, setRequestError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const previousEndPreview = useMemo(() => {
    if (!values.effectiveDate || values.effectiveDate <= assignment.startDate) {
      return "—";
    }
    const date = new Date(`${values.effectiveDate}T00:00:00.000Z`);
    date.setUTCDate(date.getUTCDate() - 1);
    return formatPersianDate(date.toISOString().slice(0, 10));
  }, [assignment.startDate, values.effectiveDate]);

  const updateValue = <K extends keyof FormValues>(
    field: K,
    value: FormValues[K],
  ) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setRequestError("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrors({});
    setRequestError("");
    setIsSaving(true);

    try {
      await jobChangeSchema.validate(values, {
        abortEarly: false,
        context: { startDate: assignment.startDate },
      });

      const { data } = await api.post<JobChangeResponse>(
        `/me/profile/person/jobs/${encodeURIComponent(assignment.id)}/change`,
        {
          newJobId: values.newJobId,
          effectiveDate: values.effectiveDate,
          isPrimary: values.isPrimary,
          proficiencyLevel: values.proficiencyLevel || null,
          description: values.description.trim() || null,
        },
      );
      onCompleted(data.data);
    } catch (error) {
      if (error instanceof yup.ValidationError) {
        const next: Partial<Record<keyof FormValues, string>> = {};
        for (const validationError of error.inner) {
          if (
            validationError.path &&
            validationError.path in values &&
            !next[validationError.path as keyof FormValues]
          ) {
            next[validationError.path as keyof FormValues] =
              validationError.message;
          }
        }
        setErrors(next);
      } else {
        setRequestError(
          getApiErrorMessage(error, "تغییر شغل انجام نشد."),
        );
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      isOpen={open}
      onClose={() => {
        if (!isSaving) onClose();
      }}
      title="تغییر شغل"
    >
      <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)}>
        <p className="text-sm leading-6 text-text-secondary">
          سابقهٔ فعلی با وضعیت غیرفعال خاتمه می‌یابد و سابقهٔ جدیدی برای شغل
          مقصد ثبت می‌شود. فقط شغل‌هایی که مسیر پیشرفت فعال از شغل فعلی دارند
          قابل انتخاب هستند.
        </p>
        {pathsLoadError ? (
          <p className="text-sm text-danger" role="alert">
            {pathsLoadError}
          </p>
        ) : null}

        <dl className="grid gap-2 rounded-xl border border-border bg-background p-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-text-secondary">شغل فعلی</dt>
            <dd className="font-semibold text-text-primary">
              {assignment.job.title}
            </dd>
          </div>
          <div>
            <dt className="text-text-secondary">شروع این سابقه</dt>
            <dd className="font-semibold text-text-primary">
              {formatPersianDate(assignment.startDate)}
            </dd>
          </div>
        </dl>

        <label className="text-sm font-medium text-text-primary">
          شغل مقصد *
          <Select
            value={values.newJobId}
            disabled={isSaving || jobOptions.length === 0}
            onChange={(event) =>
              updateValue("newJobId", event.currentTarget.value)
            }
            className={fieldClassName}
          >
            <option value="">انتخاب شغل</option>
            {jobOptions.map((job) => (
              <option key={job.id} value={job.id}>
                {job.title}
              </option>
            ))}
          </Select>
          {errors.newJobId && (
            <span className="mt-1 block text-xs text-danger" role="alert">
              {errors.newJobId}
            </span>
          )}
        </label>

        <div className="grid gap-3 sm:grid-cols-2 mt-4">
          <label className="text-sm font-medium text-text-primary">
            تاریخ مؤثر (شروع شغل جدید) *
            <PersianDatePicker
              value={values.effectiveDate}
              disabled={isSaving}
              onChange={(value) => updateValue("effectiveDate", value)}
              className={fieldClassName}
            />
            {errors.effectiveDate && (
              <span className="mt-1 block text-xs text-danger" role="alert">
                {errors.effectiveDate}
              </span>
            )}
          </label>
          <div className="text-sm text-text-secondary">
            <span className="font-medium text-text-primary">پایان سابقهٔ قبلی</span>
            <span className="mt-2 block rounded-xl border border-border bg-background px-3 py-3 font-semibold text-text-primary">
              {previousEndPreview}
            </span>
            <span className="mt-1 block text-xs leading-5">
              روز قبل از تاریخ مؤثر، مطابق قرارداد بازهٔ زمانی سیستم.
            </span>
          </div>
        </div>

        <label className="flex items-center gap-3 rounded-xl border border-border bg-background p-3 text-sm font-medium text-text-primary">
          <Input
            type="checkbox"
            checked={values.isPrimary}
            disabled={isSaving}
            onChange={(event) =>
              updateValue("isPrimary", event.currentTarget.checked)
            }
            className="size-4 accent-primary"
          />
          شغل جدید، شغل اصلی من است
        </label>

        <label className="text-sm font-medium text-text-primary">
          سطح تسلط به شغل جدید
          <Select
            value={values.proficiencyLevel}
            disabled={isSaving}
            onChange={(event) =>
              updateValue(
                "proficiencyLevel",
                event.currentTarget.value as JobProficiencyLevel | "",
              )
            }
            className={fieldClassName}
          >
            <option value="">انتخاب نشده</option>
            {jobProficiencyLevels.map((level) => (
              <option key={level} value={level}>
                {proficiencyLabels[level]}
              </option>
            ))}
          </Select>
        </label>

        <label className="text-sm font-medium text-text-primary">
          توضیحات سابقهٔ جدید
          <Textarea
            rows={2}
            maxLength={10000}
            value={values.description}
            disabled={isSaving}
            onChange={(event) =>
              updateValue("description", event.currentTarget.value)
            }
            className="mt-2 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-text-primary"
          />
        </label>

        <label className="flex items-start gap-2 text-sm text-text-primary">
          <Input
            type="checkbox"
            checked={values.confirmed}
            disabled={isSaving}
            onChange={(event) =>
              updateValue("confirmed", event.currentTarget.checked)
            }
            className="mt-1 size-4 accent-primary"
          />
          خاتمهٔ سابقهٔ «{assignment.job.title}» و شروع شغل مقصد از تاریخ مؤثر را
          تأیید می‌کنم.
        </label>
        {errors.confirmed && (
          <p className="text-xs text-danger" role="alert">
            {errors.confirmed}
          </p>
        )}

        {requestError && (
          <p className="text-sm text-danger" role="alert">
            {requestError}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <Button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm font-semibold text-text-secondary"
          >
            <X className="size-4" aria-hidden="true" />
            انصراف
          </Button>
          <Button
            type="submit"
            disabled={isSaving || jobOptions.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            {isSaving ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="size-4" aria-hidden="true" />
            )}
            {isSaving ? "در حال ثبت..." : "ثبت تغییر شغل"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}