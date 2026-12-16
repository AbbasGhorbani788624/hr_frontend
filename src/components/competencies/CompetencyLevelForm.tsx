import { Textarea } from "../ui/Textarea";
import { useState, type FormEvent } from "react";
import * as yup from "yup";
import { LoaderCircle, Plus, Save, Trash2, X } from "lucide-react";
import { getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { PersianNumberInput } from "../ui/PersianNumberInput";
import { toFarsiNumber } from "../../utils/TofarsiNumber";

export type CompetencyLevelFormValues = {
  level: string;
  title: string;
  description: string;
  behavioralIndicators: string[];
  legacyBehavioralIndicators: unknown;
  hasLegacyBehavioralIndicators: boolean;
  preserveOriginalBehavioralIndicators: boolean;
};

export type CompetencyLevelPayload = {
  level: number;
  title: string;
  description: string | null;
  behavioralIndicators: unknown | null;
};

export type CompetencyLevel = {
  id: string;
  competencyId: string;
  level: number;
  title: string;
  description: string | null;
  behavioralIndicators: unknown;
};

const levelSchema = yup.object({
  level: yup
    .string()
    .required("شماره سطح الزامی است.")
    .test(
      "positive-integer",
      "شماره سطح باید عدد صحیح مثبت باشد.",
      (value) => Boolean(value && Number.isInteger(Number(value)) && Number(value) >= 1),
    ),
  title: yup
    .string()
    .trim()
    .required("عنوان سطح الزامی است.")
    .max(255, "عنوان سطح حداکثر ۲۵۵ نویسه باشد."),
  description: yup.string(),
  behavioralIndicators: yup
    .array()
    .of(yup.string().defined())
    .required()
    .test(
      "non-empty-indicators",
      "شاخص رفتاری خالی را تکمیل یا حذف کنید.",
      (items, context) =>
        context.parent.preserveOriginalBehavioralIndicators ||
        (items ?? []).every((indicator) => indicator.trim().length > 0),
    ),
  hasLegacyBehavioralIndicators: yup.boolean().required(),
  preserveOriginalBehavioralIndicators: yup.boolean().required(),
});

const inputClassName =
  "h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15";

export function CompetencyLevelForm({
  initialValues,
  isEditing,
  inModal = false,
  onCancel,
  onSubmit,
}: {
  initialValues: CompetencyLevelFormValues;
  isEditing: boolean;
  inModal?: boolean;
  onCancel: () => void;
  onSubmit: (payload: CompetencyLevelPayload) => Promise<void>;
}) {
  const [values, setValues] = useState(initialValues);
  const [fieldErrors, setFieldErrors] = useState<
    Record<string, string | undefined>
  >({});
  const [requestError, setRequestError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const updateValue = (field: "level" | "title" | "description", value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    setRequestError("");
  };

  const updateIndicator = (index: number, value: string) => {
    setValues((current) => ({
      ...current,
      behavioralIndicators: current.behavioralIndicators.map((indicator, itemIndex) =>
        itemIndex === index ? value : indicator,
      ),
      preserveOriginalBehavioralIndicators: false,
    }));
    setRequestError("");
  };

  const addIndicator = () => {
    setValues((current) => ({
      ...current,
      behavioralIndicators: [...current.behavioralIndicators, ""],
      hasLegacyBehavioralIndicators: false,
      preserveOriginalBehavioralIndicators: false,
    }));
    setRequestError("");
  };

  const removeIndicator = (index: number) => {
    setValues((current) => ({
      ...current,
      behavioralIndicators: current.behavioralIndicators.filter(
        (_, itemIndex) => itemIndex !== index,
      ),
      preserveOriginalBehavioralIndicators: false,
    }));
    setRequestError("");
  };

  const convertLegacyIndicators = () => {
    if (
      !window.confirm(
        "ساختار قبلی به‌صورت یک متن در فهرست قرار می‌گیرد. پس از ذخیره، نوع داده به فهرست متنی تبدیل می‌شود. ادامه می‌دهید؟",
      )
    ) {
      return;
    }

    let text: string;
    try {
      text =
        JSON.stringify(values.legacyBehavioralIndicators, null, 2) ?? "";
    } catch {
      setRequestError("تبدیل شاخص‌های قبلی انجام نشد.");
      return;
    }

    setValues((current) => ({
      ...current,
      behavioralIndicators: text ? [text] : [],
      hasLegacyBehavioralIndicators: false,
      preserveOriginalBehavioralIndicators: false,
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFieldErrors({});
    setRequestError("");
    setIsSaving(true);

    try {
      const validated = await levelSchema.validate(values, { abortEarly: false });
      await onSubmit({
        level: Number(validated.level),
        title: validated.title.trim(),
        description: validated.description?.trim() || null,
        behavioralIndicators: validated.hasLegacyBehavioralIndicators
          ? values.legacyBehavioralIndicators
          : validated.preserveOriginalBehavioralIndicators
            ? values.legacyBehavioralIndicators
            : validated.behavioralIndicators.filter((indicator) =>
                indicator.trim(),
              ),
      });
    } catch (error) {
      if (error instanceof yup.ValidationError) {
        const nextErrors: Record<string, string> = {};
        for (const validationError of error.inner) {
          if (validationError.path && !nextErrors[validationError.path]) {
            nextErrors[validationError.path] = validationError.message;
          }
        }
        setFieldErrors(nextErrors);
      } else {
        setRequestError(
          getApiErrorMessage(error, "ذخیره سطح شایستگی انجام نشد."),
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
          : "space-y-4 rounded-xl border border-primary/20 bg-primary-light/20 p-4"
      }
      onSubmit={handleSubmit}
      noValidate
    >
      {!inModal ? (
        <h4 className="text-sm font-bold text-text-primary">
          {isEditing ? "ویرایش سطح" : "افزودن سطح"}
        </h4>
      ) : null}
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label
            htmlFor="level-number"
            className="mb-2 block text-sm font-medium text-text-primary"
          >
            شماره سطح *
          </label>
          <PersianNumberInput
            id="level-number"
            value={values.level}
            onValueChange={(value) => updateValue("level", value)}
            aria-invalid={Boolean(fieldErrors.level)}
            className={`${inputClassName} ${
              fieldErrors.level ? "border-danger focus:border-danger" : ""
            }`}
          />
          {fieldErrors.level && (
            <p className="mt-1.5 text-xs text-danger" role="alert">
              {fieldErrors.level}
            </p>
          )}
        </div>
        <div>
          <label
            htmlFor="level-title"
            className="mb-2 block text-sm font-medium text-text-primary"
          >
            عنوان سطح *
          </label>
          <Input
            id="level-title"
            value={values.title}
            maxLength={255}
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
        <div className="md:col-span-2">
          <label
            htmlFor="level-description"
            className="mb-2 block text-sm font-medium text-text-primary"
          >
            توضیحات
          </label>
          <Textarea
            id="level-description"
            value={values.description}
            onChange={(event) =>
              updateValue("description", event.currentTarget.value)
            }
            className="min-h-20 w-full resize-y rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
          />
        </div>
        <div className="space-y-3 md:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h5 className="text-sm font-medium text-text-primary">
                شاخص‌های رفتاری
              </h5>
              <p className="mt-1 text-xs leading-5 text-text-secondary">
                هر شاخص را جداگانه اضافه کنید.
              </p>
            </div>
            <Button
              type="button"
              onClick={addIndicator}
              disabled={values.hasLegacyBehavioralIndicators}
              className="flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-medium text-primary hover:bg-primary-light disabled:opacity-50"
            >
              <Plus className="size-4" aria-hidden="true" />
              افزودن شاخص
            </Button>
          </div>

          {values.hasLegacyBehavioralIndicators && (
            <div className="space-y-2 rounded-xl border border-warning/30 bg-warning/10 p-3">
              <p className="text-xs leading-5 text-text-secondary">
                دادهٔ قبلی با قالب ساختاری متفاوت است و تا وقتی تبدیل را انتخاب
                نکنید، بدون تغییر حفظ می‌شود.
              </p>
              <pre
                dir="ltr"
                className="max-h-40 overflow-auto rounded-lg bg-background p-3 text-xs leading-5 text-text-secondary"
              >
                {JSON.stringify(values.legacyBehavioralIndicators, null, 2)}
              </pre>
              <Button
                type="button"
                onClick={convertLegacyIndicators}
                className="rounded-lg border border-warning/40 px-3 py-1.5 text-xs font-medium text-text-primary hover:bg-warning/10"
              >
                تبدیل مقدار قبلی به یک مورد متنی
              </Button>
            </div>
          )}

          {!values.hasLegacyBehavioralIndicators &&
            values.behavioralIndicators.map((indicator, index) => (
              <div
                key={`indicator-${index}`}
                className="flex items-start gap-2"
              >
                <Textarea
                  aria-label={`شاخص رفتاری ${toFarsiNumber(index + 1)}`}
                  value={indicator}
                  onChange={(event) =>
                    updateIndicator(index, event.currentTarget.value)
                  }
                  className="min-h-16 w-full resize-y rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                />
                <Button
                  type="button"
                  aria-label={`حذف شاخص رفتاری ${toFarsiNumber(index + 1)}`}
                  onClick={() => removeIndicator(index)}
                  className="flex size-10 shrink-0 items-center justify-center rounded-lg text-danger hover:bg-danger/10"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </Button>
              </div>
            ))}

          {fieldErrors.behavioralIndicators && (
            <p className="text-xs text-danger" role="alert">
              {fieldErrors.behavioralIndicators}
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
          className="flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-sm text-text-secondary hover:bg-background disabled:opacity-60"
        >
          <X className="size-4" aria-hidden="true" />
          انصراف
        </Button>
        <Button
          type="submit"
          disabled={isSaving}
          className="flex h-9 min-w-28 items-center justify-center gap-2 rounded-lg bg-primary px-3 text-sm font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSaving ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="size-4" aria-hidden="true" />
          )}
          {isSaving ? "در حال ذخیره..." : "ذخیره سطح"}
        </Button>
      </div>
    </form>
  );
}
