import { Textarea } from "../ui/Textarea";
import { Select } from "../ui/Select";
import { useState, type FormEvent } from "react";
import * as yup from "yup";
import { LoaderCircle, Save, X } from "lucide-react";
import { getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import type { CategoryParentOption } from "./CompetencyCategoryTree";
import {
  competencySchema,
  type CompetencyFormValues,
  type CompetencyPayload,
} from "./competencySchema";

type FieldErrors = Record<string, string | undefined>;

const inputClassName =
  "h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15";

const competencyTypeOptions = [
  { value: "", label: "انتخاب نشده" },
  { value: "GENERAL", label: "عمومی" },
  { value: "SPECIALIZED", label: "تخصصی" },
  { value: "MANAGERIAL", label: "مدیریتی" },
  { value: "BEHAVIORAL", label: "رفتاری" },
];

const measurementMethodOptions = [
  { value: "", label: "انتخاب نشده" },
  { value: "EXAM", label: "آزمون" },
  { value: "OBSERVATION", label: "مشاهده" },
  { value: "INTERVIEW", label: "مصاحبه" },
  { value: "ASSESSMENT", label: "ارزیابی" },
];

export function CompetencyForm({
  initialValues,
  categoryOptions,
  isEditing,
  categoryLoadError,
  isLoadingCategories,
  inModal = false,
  onCancel,
  onSubmit,
}: {
  initialValues: CompetencyFormValues;
  categoryOptions: CategoryParentOption[];
  isEditing: boolean;
  categoryLoadError: string;
  isLoadingCategories: boolean;
  inModal?: boolean;
  onCancel: () => void;
  onSubmit: (payload: CompetencyPayload) => Promise<void>;
}) {
  const [values, setValues] = useState(initialValues);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [requestError, setRequestError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const updateValue = (field: keyof CompetencyFormValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    setRequestError("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFieldErrors({});
    setRequestError("");
    setIsSaving(true);

    try {
      const validated = await competencySchema.validate(values, {
        abortEarly: false,
      });
      await onSubmit({
        categoryId: validated.categoryId || null,
        name: validated.name.trim(),
        description: validated.description || null,
        competencyType: validated.competencyType || null,
        measurementMethod: validated.measurementMethod || null,
        status: validated.status,
      });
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
        setRequestError(
          getApiErrorMessage(error, "ذخیره شایستگی انجام نشد."),
        );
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
            {isEditing ? "ویرایش شایستگی" : "شایستگی جدید"}
          </h3>
          <p className="mt-1 text-sm leading-6 text-text-secondary">
            مشخصات شایستگی را وارد کنید. دسته‌بندی، نوع و روش سنجش اختیاری
            هستند.
          </p>
          <p className="mt-1 text-xs leading-5 text-text-secondary">
            کد شایستگی هنگام ایجاد به‌صورت خودکار از نام ساخته می‌شود و با تغییر
            نام تغییر نمی‌کند.
          </p>
        </div>
      ) : (
        <p className="text-xs leading-5 text-text-secondary">
          کد شایستگی هنگام ایجاد به‌صورت خودکار از نام ساخته می‌شود و با تغییر نام
          تغییر نمی‌کند.
        </p>
      )}

      {categoryLoadError && (
        <p
          className="rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm leading-6 text-text-secondary"
          role="status"
        >
          فهرست دسته‌بندی‌ها دریافت نشد؛ می‌توانید شایستگی را بدون دسته ایجاد
          کنید. {categoryLoadError}
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label
            htmlFor="competency-name"
            className="mb-2 block text-sm font-medium text-text-primary"
          >
            نام شایستگی *
          </label>
          <Input
            id="competency-name"
            value={values.name}
            onChange={(event) => updateValue("name", event.currentTarget.value)}
            aria-invalid={Boolean(fieldErrors.name)}
            className={`${inputClassName} ${
              fieldErrors.name ? "border-danger focus:border-danger" : ""
            }`}
          />
          {fieldErrors.name && (
            <p className="mt-1.5 text-xs text-danger" role="alert">
              {fieldErrors.name}
            </p>
          )}
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <label
              htmlFor="competency-category"
              className="block text-sm font-medium text-text-primary"
            >
              دسته‌بندی
            </label>
          </div>
          <Select
            id="competency-category"
            value={values.categoryId}
            onChange={(event) =>
              updateValue("categoryId", event.currentTarget.value)
            }
            disabled={Boolean(categoryLoadError) || isLoadingCategories}
            className={`${inputClassName} disabled:cursor-not-allowed disabled:opacity-60`}
          >
            <option value="">بدون دسته‌بندی</option>
            {isEditing &&
              values.categoryId &&
              !categoryOptions.some(
                (category) => category.id === values.categoryId,
              ) && (
                <option value={values.categoryId}>دسته‌بندی فعلی</option>
              )}
            {categoryOptions.map((category) => (
              <option key={category.id} value={category.id}>
                {category.label}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <label
            htmlFor="competency-type"
            className="mb-2 block text-sm font-medium text-text-primary"
          >
            نوع شایستگی
          </label>
          <Select
            id="competency-type"
            value={values.competencyType}
            onChange={(event) =>
              updateValue("competencyType", event.currentTarget.value)
            }
            className={inputClassName}
          >
            {competencyTypeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <label
            htmlFor="competency-measurement-method"
            className="mb-2 block text-sm font-medium text-text-primary"
          >
            روش سنجش
          </label>
          <Select
            id="competency-measurement-method"
            value={values.measurementMethod}
            onChange={(event) =>
              updateValue("measurementMethod", event.currentTarget.value)
            }
            className={inputClassName}
          >
            {measurementMethodOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <label
            htmlFor="competency-status"
            className="mb-2 block text-sm font-medium text-text-primary"
          >
            وضعیت
          </label>
          <Select
            id="competency-status"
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
            htmlFor="competency-description"
            className="mb-2 block text-sm font-medium text-text-primary"
          >
            توضیحات
          </label>
          <Textarea
            id="competency-description"
            value={values.description}
            onChange={(event) =>
              updateValue("description", event.currentTarget.value)
            }
            className="min-h-24 w-full resize-y rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
          />
        </div>
      </div>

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
