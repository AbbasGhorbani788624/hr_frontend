import { Textarea } from "../ui/Textarea";
import { Select } from "../ui/Select";
import { useState, type FormEvent } from "react";
import * as yup from "yup";
import { LoaderCircle, Save, X } from "lucide-react";
import { getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import {
  competencyCategorySchema,
  type CompetencyCategoryFormValues,
  type CompetencyCategoryPayload,
} from "./competencyCategorySchema";
import type { CategoryParentOption } from "./CompetencyCategoryTree";

type FieldErrors = Record<string, string | undefined>;

const inputClassName =
  "h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15";

export function CompetencyCategoryForm({
  initialValues,
  parentOptions,
  isEditing,
  inModal = false,
  onCancel,
  onSubmit,
}: {
  initialValues: CompetencyCategoryFormValues;
  parentOptions: CategoryParentOption[];
  isEditing: boolean;
  inModal?: boolean;
  onCancel: () => void;
  onSubmit: (payload: CompetencyCategoryPayload) => Promise<void>;
}) {
  const [values, setValues] = useState(initialValues);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [requestError, setRequestError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const updateValue = (
    field: keyof CompetencyCategoryFormValues,
    value: string,
  ) => {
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
      const validated = await competencyCategorySchema.validate(values, {
        abortEarly: false,
      });
      await onSubmit({
        name: validated.name.trim(),
        description: validated.description?.trim() || null,
        parentId: validated.parentId || null,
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
          getApiErrorMessage(error, "ذخیره دسته‌بندی انجام نشد."),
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
            {isEditing ? "ویرایش دسته‌بندی" : "دسته‌بندی جدید"}
          </h3>
          <p className="mt-1 text-sm leading-6 text-text-secondary">
            ساختار دسته‌بندی‌ها درختی است؛ برای ایجاد دسته‌بندی اصلی، والد را
            انتخاب نکنید.
          </p>
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label
            htmlFor="category-name"
            className="mb-2 block text-sm font-medium text-text-primary"
          >
            نام دسته‌بندی *
          </label>
          <Input
            id="category-name"
            name="name"
            value={values.name}
            maxLength={100}
            onChange={(event) => updateValue("name", event.currentTarget.value)}
            aria-invalid={Boolean(fieldErrors.name)}
            aria-describedby={fieldErrors.name ? "category-name-error" : undefined}
            className={`${inputClassName} ${
              fieldErrors.name ? "border-danger focus:border-danger" : ""
            }`}
          />
          {fieldErrors.name && (
            <p
              id="category-name-error"
              className="mt-1.5 text-xs text-danger"
              role="alert"
            >
              {fieldErrors.name}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="category-parent"
            className="mb-2 block text-sm font-medium text-text-primary"
          >
            دسته‌بندی والد
          </label>
          <Select
            id="category-parent"
            name="parentId"
            value={values.parentId}
            onChange={(event) =>
              updateValue("parentId", event.currentTarget.value)
            }
            className={inputClassName}
          >
            <option value="">بدون والد (دسته‌بندی اصلی)</option>
            {parentOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>

        <div className="md:col-span-2">
          <label
            htmlFor="category-description"
            className="mb-2 block text-sm font-medium text-text-primary"
          >
            توضیحات
          </label>
          <Textarea
            id="category-description"
            name="description"
            value={values.description}
            maxLength={1000}
            onChange={(event) =>
              updateValue("description", event.currentTarget.value)
            }
            aria-invalid={Boolean(fieldErrors.description)}
            className={`min-h-24 w-full resize-y rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-text-primary outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15 ${
              fieldErrors.description
                ? "border-danger focus:border-danger"
                : ""
            }`}
          />
          {fieldErrors.description && (
            <p className="mt-1.5 text-xs text-danger" role="alert">
              {fieldErrors.description}
            </p>
          )}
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
