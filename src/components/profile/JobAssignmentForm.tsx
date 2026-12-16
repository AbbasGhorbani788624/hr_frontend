import { Input } from "../ui/Input";
import { Textarea } from "../ui/Textarea";
import { Select } from "../ui/Select";
import { useState, type FormEvent } from "react";
import * as yup from "yup";
import { LoaderCircle, Save, X } from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { PersianDatePicker } from "../ui/PersianDatePicker";
import {
  jobAssignmentSchema,
  jobProficiencyLevels,
  type JobProficiencyLevel,
  type JobAssignment,
  type JobAssignmentResponse,
  type JobAssignmentValues,
  type JobOption,
} from "./jobProfileSchema";

type FieldErrors = Partial<Record<keyof JobAssignmentValues, string>>;

const fieldClassName =
  "mt-2 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60";

const proficiencyLabels: Record<JobProficiencyLevel, string> = {
  BEGINNER: "مبتدی",
  BASIC: "پایه",
  INTERMEDIATE: "متوسط",
  ADVANCED: "پیشرفته",
  EXPERT: "متخصص",
};

function toValues(assignment?: JobAssignment): JobAssignmentValues {
  return {
    jobId: assignment?.jobId ?? "",
    isPrimary: assignment?.isPrimary ?? false,
    proficiencyLevel: assignment?.proficiencyLevel ?? "",
    startDate: assignment?.startDate ?? "",
    endDate: assignment?.endDate ?? "",
    status: assignment?.status ?? "ACTIVE",
    description: assignment?.description ?? "",
  };
}

export function JobAssignmentForm({
  assignment,
  availableJobs,
  onCancel,
  onSaved,
}: {
  assignment?: JobAssignment;
  availableJobs: JobOption[];
  onCancel: () => void;
  onSaved: (assignment: JobAssignment) => void;
}) {
  const [values, setValues] = useState(() => toValues(assignment));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [requestError, setRequestError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const updateValue = <K extends keyof JobAssignmentValues>(
    field: K,
    value: JobAssignmentValues[K],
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
      await jobAssignmentSchema.validate(values, { abortEarly: false });
      const requestBody = {
        jobId: values.jobId,
        isPrimary: values.isPrimary,
        proficiencyLevel: values.proficiencyLevel || null,
        startDate: values.startDate,
        endDate: values.endDate || null,
        status: values.status,
        description: values.description.trim() || null,
      };
      const { jobId, ...unchangedJobBody } = requestBody;

      const { data } = assignment
        ? await api.patch<JobAssignmentResponse>(
            `/me/profile/person/jobs/${encodeURIComponent(assignment.id)}`,
            values.jobId === assignment.jobId
              ? unchangedJobBody
              : { jobId, ...unchangedJobBody },
          )
        : await api.post<JobAssignmentResponse>(
            "/me/profile/person/jobs",
            requestBody,
          );
      onSaved(data.data);
    } catch (error) {
      if (error instanceof yup.ValidationError) {
        const nextErrors: FieldErrors = {};
        for (const validationError of error.inner) {
          if (
            validationError.path &&
            validationError.path in values &&
            !nextErrors[validationError.path as keyof JobAssignmentValues]
          ) {
            nextErrors[validationError.path as keyof JobAssignmentValues] =
              validationError.message;
          }
        }
        setErrors(nextErrors);
      } else {
        setRequestError(
          getApiErrorMessage(error, "ذخیره سابقه شغلی انجام نشد."),
        );
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form
      className="space-y-5 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6"
      onSubmit={(event) => void handleSubmit(event)}
      noValidate
    >
      <header>
        <h3 className="text-lg font-bold text-text-primary">
          {assignment ? "ویرایش سابقه شغلی" : "ثبت سابقه شغلی"}
        </h3>
        <p className="mt-1 text-sm leading-6 text-text-secondary">
          سابقه‌ها مستقل ذخیره می‌شوند؛ تاریخ شروع الزامی و سایر اطلاعات قابل
          تکمیل هستند.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        {assignment ? (
          <div className="rounded-xl border border-border bg-background p-4 sm:col-span-2">
            <p className="text-xs font-medium text-text-secondary">عنوان شغل</p>
            <p className="mt-2 text-sm font-semibold text-text-primary">
              {assignment.job.title}
            </p>
            <p className="mt-1 text-xs leading-5 text-text-secondary">
              برای تغییر واقعی شغل از عملیات «تغییر شغل» استفاده کنید.
            </p>
          </div>
        ) : (
          <label className="text-sm font-medium text-text-primary sm:col-span-2">
            عنوان شغل *
            <Select
              required
              value={values.jobId}
              onChange={(event) =>
                updateValue("jobId", event.currentTarget.value)
              }
              disabled={isSaving}
              aria-invalid={Boolean(errors.jobId)}
              className={`${fieldClassName} ${
                errors.jobId ? "border-danger" : ""
              }`}
            >
              <option value="">انتخاب شغل</option>
              {availableJobs.map((job) => (
                <option key={job.id} value={job.id}>
                  {job.title}
                </option>
              ))}
            </Select>
            {errors.jobId && (
              <span className="mt-1 block text-xs text-danger" role="alert">
                {errors.jobId}
              </span>
            )}
          </label>
        )}

        <label className="text-sm font-medium text-text-primary">
          تاریخ شروع *
          <PersianDatePicker
            required
            value={values.startDate}
            onChange={(value) => updateValue("startDate", value)}
            disabled={isSaving}
            invalid={Boolean(errors.startDate)}
            className={`${fieldClassName} ${
              errors.startDate ? "border-danger" : ""
            }`}
          />
          {errors.startDate && (
            <span className="mt-1 block text-xs text-danger" role="alert">
              {errors.startDate}
            </span>
          )}
        </label>

        <label className="text-sm font-medium text-text-primary">
          تاریخ پایان
          <PersianDatePicker
            value={values.endDate}
            onChange={(value) => updateValue("endDate", value)}
            disabled={isSaving}
            invalid={Boolean(errors.endDate)}
            className={`${fieldClassName} ${
              errors.endDate ? "border-danger" : ""
            }`}
          />
          {errors.endDate && (
            <span className="mt-1 block text-xs text-danger" role="alert">
              {errors.endDate}
            </span>
          )}
        </label>

        <label className="text-sm font-medium text-text-primary">
          وضعیت سابقه
          <Select
            value={values.status}
            onChange={(event) =>
              updateValue(
                "status",
                event.currentTarget.value as JobAssignmentValues["status"],
              )
            }
            disabled={isSaving}
            className={fieldClassName}
          >
            <option value="ACTIVE">فعال</option>
            <option value="INACTIVE">غیرفعال</option>
          </Select>
        </label>

        <label className="flex items-center gap-3 self-end rounded-xl border border-border bg-background p-3 text-sm font-medium text-text-primary">
          <Input
            type="checkbox"
            checked={values.isPrimary}
            onChange={(event) =>
              updateValue("isPrimary", event.currentTarget.checked)
            }
            disabled={isSaving}
            className="size-4 accent-primary"
          />
          این شغل، شغل اصلی من است
        </label>
        {errors.isPrimary && (
          <p className="text-xs text-danger sm:col-span-2" role="alert">
            {errors.isPrimary}
          </p>
        )}

        <label className="text-sm font-medium text-text-primary">
          سطح تسلط به شغل
          <Select
            value={values.proficiencyLevel}
            onChange={(event) =>
              updateValue(
                "proficiencyLevel",
                event.currentTarget.value as JobAssignmentValues["proficiencyLevel"],
              )
            }
            disabled={isSaving}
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

        <label className="text-sm font-medium text-text-primary sm:col-span-2">
          توضیحات
          <Textarea
            maxLength={10000}
            rows={3}
            value={values.description}
            onChange={(event) =>
              updateValue("description", event.currentTarget.value)
            }
            disabled={isSaving}
            className="mt-2 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-60"
          />
          {errors.description && (
            <span className="mt-1 block text-xs text-danger" role="alert">
              {errors.description}
            </span>
          )}
        </label>
      </div>

      {requestError && (
        <p className="text-sm leading-6 text-danger" role="alert">
          {requestError}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <Button
          type="button"
          disabled={isSaving}
          onClick={onCancel}
          className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm font-semibold text-text-secondary hover:bg-background disabled:opacity-60"
        >
          <X aria-hidden="true" className="size-4" />
          انصراف
        </Button>
        <Button
          type="submit"
          disabled={isSaving || (!assignment && availableJobs.length === 0)}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSaving ? (
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
          ) : (
            <Save aria-hidden="true" className="size-4" />
          )}
          {isSaving ? "در حال ذخیره..." : "ذخیره سابقه"}
        </Button>
      </div>
    </form>
  );
}
