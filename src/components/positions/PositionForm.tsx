import { Textarea } from "../ui/Textarea";
import { Select } from "../ui/Select";
import { useMemo, useState, type FormEvent } from "react";
import * as yup from "yup";
import { LoaderCircle, Save, X } from "lucide-react";
import { getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { PersianDatePicker } from "../ui/PersianDatePicker";
import { formatPersianDate } from "../profile/profileTableUtils";
import {
  positionSchema,
  positionTypes,
  type PositionFormValues,
  type PositionPayload,
  type PositionRecord,
  type PositionType,
} from "./positionSchema";
import { SearchableCompanyCatalogSelect } from "../filters/SearchableCompanyCatalogSelect";
import { SearchableListSelect } from "../ui/SearchableListSelect";

type FieldErrors = Partial<Record<keyof PositionFormValues, string>>;

const positionFormFields: (keyof PositionFormValues)[] = [
  "title",
  "purpose",
  "description",
  "positionType",
  "status",
];

function isPositionFormField(
  field: string | undefined,
): field is keyof PositionFormValues {
  return (
    field !== undefined &&
    positionFormFields.some((allowedField) => allowedField === field)
  );
}

const inputClassName =
  "h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-60";

const positionTypeLabels: Record<PositionType, string> = {
  MANAGERIAL: "مدیریتی",
  SUPERVISORY: "سرپرستی",
  EXPERT: "تخصصی",
  OPERATIONAL: "عملیاتی",
  ADMINISTRATIVE: "اداری",
  SUPPORT: "پشتیبانی",
  TRAINEE: "کارآموزی",
};

const emptyValues: PositionFormValues = {
  title: "",
  purpose: "",
  description: "",
  positionType: "",
  status: "ACTIVE",
  departmentId: "",
  parentPositionId: "",
  hierarchyEffectiveFrom: new Date().toISOString().slice(0, 10),
};

function toFormValues(position?: PositionRecord): PositionFormValues {
  if (!position) {
    return emptyValues;
  }

  return {
    title: position.title,
    purpose: position.purpose ?? "",
    description: position.description ?? "",
    positionType: position.isManagerial
      ? "MANAGERIAL"
      : position.positionType ?? "",
    status: position.status,
    departmentId: position.departmentId ?? "",
    parentPositionId: "",
    hierarchyEffectiveFrom: new Date().toISOString().slice(0, 10),
  };
}

function toPayload(values: PositionFormValues): PositionPayload {
  const purpose = values.purpose.trim();
  const description = values.description.trim();
  return {
    title: values.title.trim(),
    purpose: purpose || null,
    description: description || null,
    positionType: values.positionType || null,
    managementLevel: null,
    capacity: 1,
    isManagerial: values.positionType === "MANAGERIAL",
    status: values.status,
    departmentId: values.departmentId.trim() || null,
    parentPositionId: values.parentPositionId.trim() || null,
    hierarchyEffectiveFrom: values.hierarchyEffectiveFrom || undefined,
  };
}

export function PositionForm({
  inModal = false,
  position,
  departments = [],
  departmentsLoading = false,
  parentOptions = [],
  initialParentPositionId = "",
  showDepartmentField = false,
  showHierarchyField = false,
  excludedParentPositionIds = new Set<string>(),
  hierarchyHistory = [],
  onCancel,
  onSubmit,
}: {
  inModal?: boolean;
  position?: PositionRecord;
  departments?: { id: string; name: string }[];
  departmentsLoading?: boolean;
  parentOptions?: { id: string; title: string }[];
  initialParentPositionId?: string;
  showDepartmentField?: boolean;
  showHierarchyField?: boolean;
  /** جلوگیری از انتخاب خود پست یا زیرمجموعه به‌عنوان بالادست */
  excludedParentPositionIds?: Set<string>;
  onCancel: () => void;
  onSubmit: (payload: PositionPayload) => Promise<void>;
  hierarchyHistory?: {
    id: string;
    parentPosition?: { title: string } | null;
    startDate: string;
    endDate: string | null;
    status: string;
  }[];
}) {
  const [values, setValues] = useState(() => ({
    ...toFormValues(position),
    parentPositionId: initialParentPositionId,
  }));
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [requestError, setRequestError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const departmentOptions = useMemo(
    () =>
      departments.map((department) => ({
        id: department.id,
        label: department.name,
      })),
    [departments],
  );
  const selectedDepartmentLabel = useMemo(
    () =>
      departments.find((department) => department.id === values.departmentId)
        ?.name,
    [departments, values.departmentId],
  );
  const selectedParentPositionLabel = useMemo(
    () =>
      parentOptions.find((option) => option.id === values.parentPositionId)
        ?.title,
    [parentOptions, values.parentPositionId],
  );

  const updateValue = <K extends keyof PositionFormValues>(
    field: K,
    value: PositionFormValues[K],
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
      await positionSchema.validate(values, { abortEarly: false });
      await onSubmit(toPayload(values));
    } catch (error) {
      if (error instanceof yup.ValidationError) {
        const nextErrors: FieldErrors = {};
        for (const validationError of error.inner) {
          const field = validationError.path;
          if (isPositionFormField(field) && !nextErrors[field]) {
            nextErrors[field] = validationError.message;
          }
        }
        setFieldErrors(nextErrors);
      } else {
        setRequestError(getApiErrorMessage(error, "ذخیرهٔ پست انجام نشد."));
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form
      className={
        inModal
          ? "space-y-5"
          : "space-y-5 rounded-2xl border border-primary/20 bg-surface p-5 shadow-sm sm:p-6"
      }
      onSubmit={handleSubmit}
      noValidate
    >
      {!inModal ? (
        <div>
          <h2 className="text-lg font-bold text-text-primary">
            {position ? "ویرایش پست سازمانی" : "ایجاد پست سازمانی"}
          </h2>
          <p className="mt-1 text-sm leading-6 text-text-secondary">
            اطلاعات اصلی پست را تکمیل کنید. هر پست فقط یک انتساب فعال دارد.
          </p>
        </div>
      ) : null}

      {showHierarchyField ? (
        <div>
          <label className="mb-2 block text-sm font-medium text-text-primary">
            پست بالادست (سلسله‌مراتب مدیریتی)
          </label>
          <SearchableCompanyCatalogSelect
            kind="position"
            value={values.parentPositionId}
            selectedLabel={selectedParentPositionLabel}
            excludeIds={excludedParentPositionIds}
            emptyLabel="بدون بالادست (ریشه)"
            searchPlaceholder="جستجو نام پست…"
            className={`${inputClassName} h-11`}
            onChange={(id) => updateValue("parentPositionId", id)}
          />
          <p className="mt-1 text-xs leading-5 text-text-secondary">
            پستی را انتخاب کنید که این جایگاه مستقیماً به آن گزارش می‌دهد. برای
            بالاترین جایگاه مدیریتی شرکت، گزینهٔ بدون بالادست را انتخاب کنید.
          </p>
          <label className="mb-2 mt-4 block text-sm font-medium text-text-primary">
            تاریخ شروع رابطه با بالادست
          </label>
          <PersianDatePicker
            required
            value={values.hierarchyEffectiveFrom}
            onChange={(value) => updateValue("hierarchyEffectiveFrom", value)}
            className={inputClassName}
          />
          <p className="mt-1 text-xs leading-5 text-text-secondary">
            از این تاریخ، پست انتخاب‌شده به بالادست تعیین‌شده گزارش می‌دهد. در
            صورت تغییر بالادست، رابطهٔ قبلی به‌صورت خودکار پایان می‌یابد.
          </p>
          {hierarchyHistory.length > 0 ? (
            <div className="mt-4 rounded-xl border border-border bg-background p-3 text-xs">
              <p className="mb-2 font-semibold text-text-primary">
                تاریخچه روابط مدیریتی
              </p>
              <ul className="space-y-1.5 text-text-secondary">
                {hierarchyHistory.map((row) => (
                  <li key={row.id}>
                    {row.parentPosition?.title ?? "بدون بالادست"} — از{" "}
                    {formatPersianDate(row.startDate)}
                    {row.endDate
                      ? ` تا ${formatPersianDate(row.endDate)}`
                      : " · ادامه‌دار"}
                    {row.status === "INACTIVE" ? " (پایان‌یافته)" : ""}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}

      {showDepartmentField ? (
        <div>
          <label className="mb-2 block text-sm font-medium text-text-primary">
            واحد سازمانی
          </label>
          {departmentsLoading ? (
            <p className="flex items-center gap-2 rounded-xl border border-border bg-background px-3 py-2 text-xs text-text-secondary">
              <LoaderCircle className="size-4 animate-spin" aria-hidden />
              در حال بارگذاری واحدها…
            </p>
          ) : departments.length === 0 ? (
            <p className="rounded-xl border border-warning/40 bg-warning/5 px-3 py-2 text-xs leading-5 text-text-secondary">
              واحد فعالی برای انتخاب نیست. ابتدا در گام «واحدهای سازمانی» حداقل یک
              واحد بسازید.
            </p>
          ) : (
            <SearchableListSelect
              options={departmentOptions}
              value={values.departmentId}
              selectedLabel={selectedDepartmentLabel}
              emptyLabel="انتخاب واحد…"
              searchPlaceholder="جستجو نام واحد…"
              className={`${inputClassName} h-11`}
              onChange={(id) => updateValue("departmentId", id)}
            />
          )}
          {fieldErrors.departmentId ? (
            <p className="mt-1 text-xs text-danger">{fieldErrors.departmentId}</p>
          ) : null}
        </div>
      ) : null}

      {requestError && (
        <p
          className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm leading-6 text-danger"
          role="alert"
        >
          {requestError}
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label
            htmlFor="position-title"
            className="mb-2 block text-sm font-medium text-text-primary"
          >
            عنوان پست *
          </label>
          <Input
            id="position-title"
            value={values.title}
            maxLength={150}
            disabled={isSaving}
            onChange={(event) => updateValue("title", event.currentTarget.value)}
            aria-invalid={Boolean(fieldErrors.title)}
            className={`${inputClassName} ${
              fieldErrors.title ? "border-danger" : ""
            }`}
          />
          {fieldErrors.title && (
            <p className="mt-1 text-xs text-danger" role="alert">
              {fieldErrors.title}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="position-level"
            className="mb-2 block text-sm font-medium text-text-primary"
          >
            سطح پست
          </label>
          <Select
            id="position-level"
            value={values.positionType}
            disabled={isSaving}
            onChange={(event) => {
              const value = event.currentTarget.value;
              const positionType = positionTypes.find((type) => type === value);
              if (positionType) {
                updateValue("positionType", positionType);
              } else {
                updateValue("positionType", "");
              }
            }}
            className={inputClassName}
          >
            <option value="">انتخاب نشده</option>
            {positionTypes.map((type) => (
              <option key={type} value={type}>
                {positionTypeLabels[type]}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <label
            htmlFor="position-status"
            className="mb-2 block text-sm font-medium text-text-primary"
          >
            وضعیت
          </label>
          <Select
            id="position-status"
            value={values.status}
            disabled={isSaving}
            onChange={(event) => {
              const value = event.currentTarget.value;
              if (value === "ACTIVE" || value === "INACTIVE") {
                updateValue("status", value);
              }
            }}
            className={inputClassName}
          >
            <option value="ACTIVE">فعال</option>
            <option value="INACTIVE">غیرفعال</option>
          </Select>
        </div>

        <div className="md:col-span-2">
          <label
            htmlFor="position-purpose"
            className="mb-2 block text-sm font-medium text-text-primary"
          >
            هدف پست
          </label>
        
          <Textarea
            id="position-purpose"
            value={values.purpose}
            maxLength={5000}
            disabled={isSaving}
            onChange={(event) =>
              updateValue("purpose", event.currentTarget.value)
            }
            aria-invalid={Boolean(fieldErrors.purpose)}
            className={`min-h-24 w-full resize-y rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-60 ${
              fieldErrors.purpose ? "border-danger" : ""
            }`}
            placeholder="هدف وجودی این پست در سازمان"
          />
          {fieldErrors.purpose && (
            <p className="mt-1 text-xs text-danger" role="alert">
              {fieldErrors.purpose}
            </p>
          )}
        </div>

        <div className="md:col-span-2">
          <label
            htmlFor="position-description"
            className="mb-2 block text-sm font-medium text-text-primary"
          >
            شرح وظایف / توضیحات
          </label>
          <Textarea
            id="position-description"
            value={values.description}
            maxLength={2000}
            disabled={isSaving}
            onChange={(event) =>
              updateValue("description", event.currentTarget.value)
            }
            aria-invalid={Boolean(fieldErrors.description)}
            className={`min-h-24 w-full resize-y rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-60 ${
              fieldErrors.description ? "border-danger" : ""
            }`}
          />
          {fieldErrors.description && (
            <p className="mt-1 text-xs text-danger" role="alert">
              {fieldErrors.description}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap justify-end gap-2">
        <Button
          type="button"
          onClick={onCancel}
          disabled={isSaving}
          className="flex h-10 items-center gap-2 rounded-xl border border-border px-4 text-sm font-medium text-text-secondary hover:bg-background disabled:opacity-50"
        >
          <X className="size-4" aria-hidden="true" />
          انصراف
        </Button>
        <Button
          type="submit"
          disabled={isSaving}
          className="flex h-10 min-w-32 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-60"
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
