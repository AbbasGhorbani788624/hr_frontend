"use client";

import { useId, useMemo, useState } from "react";
import {
  useForm,
  useWatch,
  type UseFormRegister,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { ContentBlock, FormField, JsonValue } from "../types/content";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { Label } from "../components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Select } from "../../../components/ui/Select";
import { useFormContext } from "../forms/form-context";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";

type Props = {
  block: Extract<ContentBlock, { type: "form" }>;
};

type SubmitFeedback =
  | { status: "success"; message: string }
  | { status: "error"; message: string }
  | null;

export function FormRenderer({ block }: Props) {
  const formId = useId();
  const [submitted, setSubmitted] = useState<Record<string, unknown> | null>(
    null
  );
  const [feedback, setFeedback] = useState<SubmitFeedback>(null);
  const formContext = useFormContext();
  const schema = useMemo(() => buildFormSchema(block.fields), [block.fields]);
  const form = useForm<Record<string, unknown>>({
    resolver: zodResolver(schema),
    defaultValues: buildDefaults(block.fields),
    shouldUnregister: true,
    mode: "onSubmit",
    reValidateMode: "onChange",
  });
  const watchedValues = useWatch({ control: form.control }) ?? {};
  const isChatBusy = formContext.isChatBusy ?? false;
  const readOnly = formContext.readOnly ?? false;
  const visibleFieldNames = block.fields
    .filter((field) => isFieldVisible(field, watchedValues))
    .map((field) => field.name);
  const visibleFields = block.fields.filter((field) =>
    visibleFieldNames.includes(field.name)
  );

  async function onSubmit(values: Record<string, unknown>) {
    setFeedback(null);
    const visibleValues = Object.fromEntries(
      visibleFields
        .filter((field) => Object.hasOwn(values, field.name))
        .map((field) => [field.name, values[field.name]])
    );

    if (readOnly) {
      return;
    }
    if (formContext.onFormSubmit) {
      try {
        const answers = visibleFields.flatMap((field) => {
          if (!Object.hasOwn(visibleValues, field.name)) return [];
          const value = visibleValues[field.name];
          if (!isJsonValue(value)) return [];
          return [{ name: field.name, label: field.label, value }];
        });
        const success = await formContext.onFormSubmit({
          title: block.title,
          answers,
        });
        if (!success) {
          setFeedback({
            status: "error",
            message: "ارسال پاسخ‌ها به دستیار انجام نشد. دوباره تلاش کنید.",
          });
          return;
        }
        setSubmitted(visibleValues);
        setFeedback({
          status: "success",
          message: "پاسخ‌ها ارسال شد؛ تحلیل در گفتگو نمایش داده می‌شود.",
        });
        return;
      } catch {
        setFeedback({
          status: "error",
          message: "ارسال پاسخ‌ها به دستیار انجام نشد. دوباره تلاش کنید.",
        });
        return;
      }
    }

    setSubmitted(visibleValues);
    setFeedback({
      status: "success",
      message: "پاسخ‌ها فقط در همین صفحه نگه داشته شدند.",
    });
  }

  const isPending = form.formState.isSubmitting;
  const isCompleted = submitted !== null && feedback?.status === "success";

  return (
    <Card className="gui-form-card">
      <CardHeader>
        <CardTitle>{block.title}</CardTitle>
        {block.description ? (
          <p className="gui-text-sm gui-muted">{block.description}</p>
        ) : null}
      </CardHeader>
      <CardContent>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="gui-form"
          noValidate
          aria-busy={isPending}
        >
          {visibleFields.map((field) => (
            <FieldControl
              key={field.name}
              id={`${formId}-${field.name}`}
              field={field}
              register={form.register}
              error={form.formState.errors[field.name]?.message as string | undefined}
              disabled={readOnly || isPending || isCompleted || isChatBusy}
              onChange={() => setFeedback(null)}
            />
          ))}
          {!readOnly ? (
            <Button
              type="submit"
              disabled={isPending || isCompleted || isChatBusy}
            >
              {isPending
                ? "در حال ارسال…"
                : (block.submitLabel ?? "ارسال پاسخ‌ها")}
            </Button>
          ) : null}
          {isChatBusy ? (
            <p role="status" className="gui-text-xs gui-muted">
              پس از پایان پاسخ فعلی می‌توانید فرم را ارسال کنید.
            </p>
          ) : null}
          {feedback ? (
            <p
              className={
                feedback.status === "error"
                  ? "gui-error-text"
                  : "gui-success-text"
              }
              role={feedback.status === "error" ? "alert" : "status"}
              aria-live="polite"
            >
              {feedback.message}
            </p>
          ) : null}
        </form>
      </CardContent>
    </Card>
  );
}

function FieldControl({
  field,
  id,
  register,
  error,
  disabled,
  onChange,
}: {
  id: string;
  field: FormField;
  register: UseFormRegister<Record<string, unknown>>;
  error?: string;
  disabled: boolean;
  onChange: () => void;
}) {
  const errorId = `${id}-error`;
  const registration = register(field.name, {
    onChange,
    valueAsNumber: field.fieldType === "number",
  });
  return (
    <div className="gui-field">
      {field.fieldType === "checkbox" ? (
        <div className="gui-row gui-gap-sm">
          <input
            id={id}
            type="checkbox"
            className="gui-checkbox"
            disabled={disabled}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
            {...registration}
          />
          <Label htmlFor={id}>
            {field.label}
            {field.required ? " *" : ""}
          </Label>
        </div>
      ) : (
        <>
          <Label htmlFor={id} className="whitespace-pre-wrap leading-6">
            {field.label}
            {field.required ? " *" : ""}
          </Label>
          {"description" in field &&
          field.description &&
          field.fieldType !== "goal_rating" ? (
            <p className="gui-text-sm gui-muted whitespace-pre-wrap leading-6">
              {field.description}
            </p>
          ) : null}
          {field.fieldType === "goal_rating" ? (
            <GoalRatingLevelPicker
              id={id}
              field={field}
              disabled={disabled}
              value={registration.value as string | undefined}
              onSelect={(next) => {
                registration.onChange({ target: { name: field.name, value: next } });
                onChange();
              }}
              error={error}
              errorId={errorId}
            />
          ) : field.fieldType === "textarea" ? (
            <Textarea
              id={id}
              rows={field.rows ?? 4}
              placeholder={field.placeholder}
              disabled={disabled}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? errorId : undefined}
              {...registration}
            />
          ) : field.fieldType === "select" ? (
            <Select
              id={id}
              className="gui-select"
              disabled={disabled}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? errorId : undefined}
              {...registration}
            >
              <option value="">انتخاب کنید…</option>
              {field.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          ) : (
            <Input
              id={id}
              type={field.fieldType}
              placeholder={
                field.fieldType === "text" || field.fieldType === "email"
                  ? field.placeholder
                  : undefined
              }
              min={field.fieldType === "number" ? field.min : undefined}
              max={field.fieldType === "number" ? field.max : undefined}
              step={field.fieldType === "number" ? field.step : undefined}
              maxLength={field.fieldType === "text" ? field.maxLength : undefined}
              disabled={disabled}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? errorId : undefined}
              {...registration}
            />
          )}
        </>
      )}
      {error ? (
        <p id={errorId} className="gui-error-text" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function buildDefaults(fields: FormField[]) {
  const defaults: Record<string, unknown> = {};
  for (const field of fields) {
    defaults[field.name] =
      field.defaultValue ??
      (field.fieldType === "checkbox"
        ? false
        : field.fieldType === "number"
          ? undefined
          : "");
  }
  return defaults;
}

function isFieldVisible(
  field: FormField,
  values: Record<string, unknown>
): boolean {
  if (!field.visibleWhen) return true;
  return values[field.visibleWhen.field] === field.visibleWhen.equals;
}

function buildFormSchema(fields: FormField[]) {
  const shape: Record<string, z.ZodTypeAny> = {};
  for (const field of fields) {
    shape[field.name] = z.unknown().optional();
  }
  return z.object(shape).strict().superRefine((values, ctx) => {
    for (const field of fields) {
      if (!isFieldVisible(field, values)) continue;
      const parsed = fieldToSchema(field).safeParse(values[field.name]);
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          ctx.addIssue({
            ...issue,
            path: [field.name, ...issue.path],
          });
        }
      }
    }
  });
}

function fieldToSchema(field: FormField): z.ZodTypeAny {
  const requiredMessage = "این فیلد الزامی است.";
  switch (field.fieldType) {
    case "text": {
      let schema = z.string().max(5000, "حداکثر ۵۰۰۰ نویسه مجاز است.");
      if (field.minLength !== undefined) {
        schema = schema.refine(
          (value) => value.length === 0 || value.length >= field.minLength!,
          `حداقل ${field.minLength} نویسه وارد کنید.`
        );
      }
      if (field.maxLength !== undefined) {
        schema = schema.max(field.maxLength, `حداکثر ${field.maxLength} نویسه مجاز است.`);
      }
      if (field.required) return schema.min(1, requiredMessage);
      return schema.optional().or(z.literal(""));
    }
    case "email": {
      const schema = z
        .string()
        .max(320, "نشانی ایمیل بیش از حد طولانی است.")
        .email("نشانی ایمیل معتبر نیست.");
      return field.required
        ? schema.min(1, requiredMessage)
        : schema.optional().or(z.literal(""));
    }
    case "number": {
      const schema = z.preprocess(
        (value) => (value === "" || (typeof value === "number" && Number.isNaN(value)) ? undefined : value),
        z.number({ error: "یک عدد معتبر وارد کنید." }).finite("عدد باید محدود باشد.")
      );
      const rangedSchema = schema.refine((value) => {
        if (typeof value !== "number") return true;
        if (field.min !== undefined && value < field.min) return false;
        if (field.max !== undefined && value > field.max) return false;
        if (field.step !== undefined) {
          const base = field.min ?? 0;
          const stepCount = (value - base) / field.step;
          if (Math.abs(stepCount - Math.round(stepCount)) > 1e-8) return false;
        }
        return true;
      }, "عدد واردشده با محدودیت‌های این فیلد سازگار نیست.");
      return field.required ? rangedSchema : rangedSchema.optional();
    }
    case "textarea": {
      const schema = z.string().max(10_000, "متن بیش از حد طولانی است.");
      return field.required
        ? schema.min(1, requiredMessage)
        : schema.optional().or(z.literal(""));
    }
    case "select": {
      const schema = z
        .string()
        .refine(
          (value) =>
            value === "" ||
            field.options.some((option) => option.value === value),
          "گزینهٔ انتخاب‌شده معتبر نیست."
        );
      return field.required
        ? schema.min(1, requiredMessage)
        : schema.optional().or(z.literal(""));
    }
    case "checkbox": {
      const schema = z.boolean();
      return field.required
        ? schema.refine((value) => value, requiredMessage)
        : schema;
    }
    case "goal_rating": {
      const schema = z
        .string()
        .refine(
          (value) =>
            value === "" ||
            field.levels.some((level) => level.value === value),
          "سطح انتخاب‌شده معتبر نیست.",
        );
      return field.required
        ? schema.min(1, requiredMessage)
        : schema.optional().or(z.literal(""));
    }
  }
}

function GoalRatingLevelPicker({
  id,
  field,
  disabled,
  value,
  onSelect,
  error,
  errorId,
}: {
  id: string;
  field: Extract<FormField, { fieldType: "goal_rating" }>;
  disabled: boolean;
  value?: string;
  onSelect: (value: string) => void;
  error?: string;
  errorId: string;
}) {
  const criteria = field.successCriteria?.trim();

  return (
    <div
      className="gui-goal-rating mt-3 rounded-xl border border-border/60 bg-background/40 p-4"
      role="group"
      aria-labelledby={id}
    >
      {criteria ? (
        <p className="gui-text-sm gui-muted mb-3 whitespace-pre-wrap leading-6">
          {criteria}
        </p>
      ) : null}
      <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        {field.levels.map((level) => {
          const selected = value === level.value;
          return (
            <li key={level.value}>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onSelect(level.value)}
                className={`h-full w-full rounded-lg border p-3 text-right text-xs transition ${
                  selected
                    ? "border-primary bg-primary/15 ring-1 ring-primary"
                    : "border-border bg-surface hover:border-primary/40"
                }`}
                aria-pressed={selected}
              >
                <p className="font-bold text-primary">
                  {toFarsiNumber(level.value)}. {level.label}
                </p>
                {level.description ? (
                  <p className="gui-muted mt-2 leading-5">{level.description}</p>
                ) : null}
              </button>
            </li>
          );
        })}
      </ol>
      {error ? (
        <p id={errorId} className="gui-error-text mt-2" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function isJsonValue(value: unknown): value is JsonValue {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "boolean"
  ) {
    return true;
  }
  if (typeof value === "number") return Number.isFinite(value);
  return false;
}
