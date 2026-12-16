import { Textarea } from "../ui/Textarea";
import { Select } from "../ui/Select";
import type { ReactNode } from "react";
import { Input } from "../ui/Input";
import type { CompanyProfileFormValues } from "./companyProfileSchema";

type FieldErrors = Record<string, string | undefined>;
type FieldName = keyof CompanyProfileFormValues;

type CompanyProfileFieldsProps = {
  values: CompanyProfileFormValues;
  errors: FieldErrors;
  onValueChange: (field: FieldName, value: string) => void;
};

const inputClassName =
  "h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none transition-colors placeholder:text-text-secondary/70 focus:border-primary focus:ring-2 focus:ring-primary/15";

const textAreaClassName =
  "min-h-28 w-full resize-y rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-text-primary outline-none transition-colors placeholder:text-text-secondary/70 focus:border-primary focus:ring-2 focus:ring-primary/15";

function TextField({
  name,
  label,
  value,
  error,
  onChange,
}: {
  name: FieldName;
  label: string;
  value: string;
  error?: string;
  onChange: (field: FieldName, value: string) => void;
}) {
  const errorId = `${name}-error`;

  return (
    <div>
      <label
        htmlFor={name}
        className="mb-2 block text-sm font-medium text-text-primary"
      >
        {label}
      </label>
      <Input
        id={name}
        name={name}
        value={value}
        onChange={(event) => onChange(name, event.currentTarget.value)}
        maxLength={150}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={`${inputClassName} ${
          error ? "border-danger focus:border-danger focus:ring-danger/15" : ""
        }`}
      />
      {error && (
        <p id={errorId} className="mt-1.5 text-xs text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function TextAreaField({
  name,
  label,
  value,
  error,
  onChange,
}: {
  name: FieldName;
  label: string;
  value: string;
  error?: string;
  onChange: (field: FieldName, value: string) => void;
}) {
  const errorId = `${name}-error`;

  return (
    <div>
      <label
        htmlFor={name}
        className="mb-2 block text-sm font-medium text-text-primary"
      >
        {label}
      </label>
      <Textarea
        id={name}
        name={name}
        value={value}
        onChange={(event) => onChange(name, event.currentTarget.value)}
        maxLength={10000}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={`${textAreaClassName} ${
          error ? "border-danger focus:border-danger focus:ring-danger/15" : ""
        }`}
      />
      {error && (
        <p id={errorId} className="mt-1.5 text-xs text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function FieldGroup({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
      <div className="mb-5">
        <h2 className="text-base font-bold text-text-primary">{title}</h2>
        <p className="mt-1 text-sm leading-6 text-text-secondary">
          {description}
        </p>
      </div>
      {children}
    </section>
  );
}

export function CompanyProfileFields({
  values,
  errors,
  onValueChange,
}: CompanyProfileFieldsProps) {
  const updateRegion = (region: string) => {
    if (region === "IRAN" || region === "INTERNATIONAL") {
      onValueChange("region", region);
    }
  };

  return (
    <div className="space-y-5">
      <FieldGroup
        title="مشخصات شرکت"
        description="اطلاعات پایه‌ای شرکت و حوزه فعالیت آن."
      >
        <div className="grid gap-5 md:grid-cols-2">
          <TextField
            name="name"
            label="نام شرکت"
            value={values.name}
            error={errors.name}
            onChange={onValueChange}
          />
          <div>
            <label
              htmlFor="region"
              className="mb-2 block text-sm font-medium text-text-primary"
            >
              منطقه فعالیت
            </label>
            <Select
              id="region"
              name="region"
              value={values.region}
              onChange={(event) => updateRegion(event.currentTarget.value)}
              aria-invalid={Boolean(errors.region)}
              className={inputClassName}
            >
              <option value="IRAN">ایران</option>
              <option value="INTERNATIONAL">بین‌المللی</option>
            </Select>
            {errors.region && (
              <p className="mt-1.5 text-xs text-danger" role="alert">
                {errors.region}
              </p>
            )}
          </div>
          <TextField
            name="industry"
            label="صنعت"
            value={values.industry}
            error={errors.industry}
            onChange={onValueChange}
          />
          <TextField
            name="subIndustry"
            label="زیرصنعت"
            value={values.subIndustry}
            error={errors.subIndustry}
            onChange={onValueChange}
          />
          <div className="md:col-span-2">
            <TextAreaField
              name="description"
              label="معرفی شرکت"
              value={values.description}
              error={errors.description}
              onChange={onValueChange}
            />
          </div>
        </div>
      </FieldGroup>

      <FieldGroup
        title="اطلاعات صنعت"
        description="چشم‌اندازها و شاخص‌های مرتبط با صنعت فعالیت شرکت."
      >
        <div className="grid gap-5 md:grid-cols-2">
          <TextAreaField
            name="industryStrategicGoals"
            label="اهداف راهبردی صنعت"
            value={values.industryStrategicGoals}
            error={errors.industryStrategicGoals}
            onChange={onValueChange}
          />
          <TextAreaField
            name="industryMission"
            label="ماموریت صنعت"
            value={values.industryMission}
            error={errors.industryMission}
            onChange={onValueChange}
          />
          <div className="md:col-span-2">
            <TextAreaField
              name="industryKpi"
              label="شاخص‌های کلیدی صنعت"
              value={values.industryKpi}
              error={errors.industryKpi}
              onChange={onValueChange}
            />
          </div>
        </div>
      </FieldGroup>

      <FieldGroup
        title="راهبرد شرکت"
        description="اهداف، ماموریت، چشم‌انداز و شاخص‌های عملکرد شرکت."
      >
        <div className="grid gap-5 md:grid-cols-2">
          <TextAreaField
            name="strategicGoals"
            label="اهداف راهبردی شرکت"
            value={values.strategicGoals}
            error={errors.strategicGoals}
            onChange={onValueChange}
          />
          <TextAreaField
            name="mission"
            label="ماموریت شرکت"
            value={values.mission}
            error={errors.mission}
            onChange={onValueChange}
          />
          <TextAreaField
            name="vision"
            label="چشم‌انداز شرکت"
            value={values.vision}
            error={errors.vision}
            onChange={onValueChange}
          />
          <TextAreaField
            name="kpi"
            label="شاخص‌های کلیدی عملکرد شرکت"
            value={values.kpi}
            error={errors.kpi}
            onChange={onValueChange}
          />
        </div>
      </FieldGroup>
    </div>
  );
}
