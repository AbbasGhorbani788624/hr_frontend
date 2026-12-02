import { useState, type FormEvent } from "react";
import * as yup from "yup";
import { LoaderCircle, Save, X } from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { PersianDatePicker } from "../ui/PersianDatePicker";
import { PersianNumberInput } from "../ui/PersianNumberInput";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import {
  positionAssignmentSchema,
  positionAssignmentTypes,
  type PositionAssignment,
  type PositionAssignmentResponse,
  type PositionAssignmentType,
  type PositionAssignmentValues,
  type PositionOption,
} from "./positionProfileSchema";

type FieldErrors = Partial<Record<keyof PositionAssignmentValues, string>>;

const fieldClassName =
  "mt-2 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60";

const assignmentTypeLabels: Record<PositionAssignmentType, string> = {
  PRIMARY: "اصلی",
  TEMPORARY: "موقت",
  PROJECT: "پروژه‌ای",
};

const metadataStatusLabels = {
  ACTIVE: "فعال",
  SUSPENDED: "معلق",
} as const;

function toValues(assignment?: PositionAssignment): PositionAssignmentValues {
  return {
    positionId: assignment?.positionId ?? "",
    assignmentType: assignment?.assignmentType ?? "PRIMARY",
    isPrimary: assignment?.isPrimary ?? false,
    startDate: assignment?.startDate ?? "",
    endDate: assignment?.endDate ?? "",
    allocationPercentage:
      assignment?.allocationPercentage == null
        ? ""
        : String(assignment.allocationPercentage),
    status:
      assignment && assignment.status !== "CANCELLED"
        ? assignment.status
        : "ACTIVE",
  };
}

export function PositionAssignmentForm({
  assignment,
  availablePositions,
  defaultStartDate,
  minStartDate,
  onCancel,
  onSaved,
}: {
  assignment?: PositionAssignment;
  availablePositions: PositionOption[];
  defaultStartDate?: string;
  minStartDate?: string;
  onCancel: () => void;
  onSaved: (assignment: PositionAssignment) => void;
}) {
  const [values, setValues] = useState(() => {
    const base = toValues(assignment);
    if (!assignment && defaultStartDate) {
      return { ...base, startDate: defaultStartDate };
    }
    return base;
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [requestError, setRequestError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const updateValue = <K extends keyof PositionAssignmentValues>(
    field: K,
    value: PositionAssignmentValues[K],
  ) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setRequestError("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrors({});
    setRequestError("");

    if (
      minStartDate &&
      values.startDate &&
      values.startDate < minStartDate
    ) {
      setErrors({
        startDate: "تاریخ شروع پست جدید نباید قبل از پایان پست قبلی باشد.",
      });
      return;
    }

    try {
      const validationValues = assignment
        ? { ...values, status: values.status === "ENDED" ? "ACTIVE" : values.status }
        : { ...values, status: "ACTIVE" as const };
      await positionAssignmentSchema.validate(validationValues, {
        abortEarly: false,
      });
    } catch (error) {
      if (error instanceof yup.ValidationError) {
        const nextErrors: FieldErrors = {};
        for (const validationError of error.inner) {
          if (
            validationError.path &&
            validationError.path in values &&
            !nextErrors[validationError.path as keyof PositionAssignmentValues]
          ) {
            nextErrors[validationError.path as keyof PositionAssignmentValues] =
              validationError.message;
          }
        }
        setErrors(nextErrors);
      } else {
        setRequestError("اعتبارسنجی اطلاعات انتساب انجام نشد.");
      }
      return;
    }

    setIsSaving(true);
    try {
      const requestBody = {
        assignmentType: values.assignmentType,
        isPrimary: values.isPrimary,
        startDate: values.startDate,
        endDate: values.endDate || null,
        allocationPercentage: values.allocationPercentage
          ? Number(values.allocationPercentage)
          : null,
      };

      const patchStatus =
        assignment && values.status !== "ENDED" ? values.status : "ACTIVE";

      const { data } = assignment
        ? await api.patch<PositionAssignmentResponse>(
            `/me/profile/person/positions/${encodeURIComponent(assignment.id)}`,
            {
              ...requestBody,
              status: patchStatus,
            },
          )
        : await api.post<PositionAssignmentResponse>(
            "/me/profile/person/positions",
            {
              ...requestBody,
              positionId: values.positionId,
            },
          );
      onSaved(data.data);
    } catch (error) {
      setRequestError(
        getApiErrorMessage(error, "ذخیره انتساب پست انجام نشد."),
      );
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
          {assignment ? "اصلاح اطلاعات انتساب" : "ثبت انتساب پست"}
        </h3>
        <p className="mt-1 text-sm leading-6 text-text-secondary">
          {assignment
            ? "برای پایان فعالیت یا انتقال به پست دیگر از منوی «عملیات این انتساب» استفاده کنید؛ پست بعد از ثبت قابل تغییر نیست."
            : "نوع انتساب و تاریخ شروع الزامی هستند. پست بعد از ثبت قابل تغییر نیست."}
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium text-text-primary sm:col-span-2">
          پست سازمانی *
          {assignment ? (
            <Input
              value={assignment.position.title}
              disabled
              className={fieldClassName}
            />
          ) : (
            <select
              required
              value={values.positionId}
              onChange={(event) =>
                updateValue("positionId", event.currentTarget.value)
              }
              disabled={isSaving}
              aria-invalid={Boolean(errors.positionId)}
              className={`${fieldClassName} ${
                errors.positionId ? "border-danger" : ""
              }`}
            >
              <option value="">انتخاب پست</option>
              {availablePositions.map((position) => (
                <option key={position.id} value={position.id}>
                  {position.title} — {toFarsiNumber(position.positionCode)}
                </option>
              ))}
            </select>
          )}
          {errors.positionId && (
            <span className="mt-1 block text-xs text-danger" role="alert">
              {errors.positionId}
            </span>
          )}
        </label>

        <label className="text-sm font-medium text-text-primary">
          نوع انتساب *
          <select
            value={values.assignmentType}
            onChange={(event) =>
              updateValue(
                "assignmentType",
                event.currentTarget.value as PositionAssignmentType,
              )
            }
            disabled={isSaving}
            aria-invalid={Boolean(errors.assignmentType)}
            className={`${fieldClassName} ${
              errors.assignmentType ? "border-danger" : ""
            }`}
          >
            {positionAssignmentTypes.map((type) => (
              <option key={type} value={type}>
                {assignmentTypeLabels[type]}
              </option>
            ))}
          </select>
          {errors.assignmentType && (
            <span className="mt-1 block text-xs text-danger" role="alert">
              {errors.assignmentType}
            </span>
          )}
        </label>

        {assignment && values.status !== "ENDED" ? (
          <label className="text-sm font-medium text-text-primary">
            وضعیت انتساب
            <select
              value={values.status === "SUSPENDED" ? "SUSPENDED" : "ACTIVE"}
              onChange={(event) => {
                const status = event.currentTarget.value as "ACTIVE" | "SUSPENDED";
                setValues((current) => ({
                  ...current,
                  status,
                  isPrimary: status === "ACTIVE" ? current.isPrimary : false,
                }));
                setErrors((current) => ({
                  ...current,
                  status: undefined,
                  isPrimary: undefined,
                }));
                setRequestError("");
              }}
              disabled={isSaving}
              className={fieldClassName}
            >
              {(["ACTIVE", "SUSPENDED"] as const).map((status) => (
                <option key={status} value={status}>
                  {metadataStatusLabels[status]}
                </option>
              ))}
            </select>
            <span className="mt-1 block text-xs text-text-secondary">
              برای پایان فعالیت از گزینهٔ «پایان فعالیت در این پست» استفاده
              کنید.
            </span>
          </label>
        ) : null}

        <label className="text-sm font-medium text-text-primary">
          تاریخ شروع تصدی *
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
          تاریخ پایان تصدی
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

        <label className="flex items-center gap-3 self-end rounded-xl border border-border bg-background p-3 text-sm font-medium text-text-primary">
          <input
            type="checkbox"
            checked={values.isPrimary}
            onChange={(event) =>
              updateValue("isPrimary", event.currentTarget.checked)
            }
            disabled={isSaving || values.status !== "ACTIVE"}
            className="size-4 accent-primary"
          />
          پست اصلی فرد
        </label>
        {errors.isPrimary && (
          <p className="text-xs text-danger sm:col-span-2" role="alert">
            {errors.isPrimary}
          </p>
        )}

        <label className="text-sm font-medium text-text-primary">
          درصد تخصیص زمان
          <PersianNumberInput
            decimal
            value={values.allocationPercentage}
            onValueChange={(value) =>
              updateValue("allocationPercentage", value)
            }
            disabled={isSaving}
            aria-invalid={Boolean(errors.allocationPercentage)}
            className={`${fieldClassName} ${
              errors.allocationPercentage ? "border-danger" : ""
            }`}
          />
          {errors.allocationPercentage && (
            <span className="mt-1 block text-xs text-danger" role="alert">
              {errors.allocationPercentage}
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
          disabled={
            isSaving || (!assignment && availablePositions.length === 0)
          }
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSaving ? (
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
          ) : (
            <Save aria-hidden="true" className="size-4" />
          )}
          {isSaving ? "در حال ذخیره..." : "ذخیره انتساب"}
        </Button>
      </div>
    </form>
  );
}
