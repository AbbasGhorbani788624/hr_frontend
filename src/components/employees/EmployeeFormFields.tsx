import { Textarea } from "../ui/Textarea";
import { Select } from "../ui/Select";
import type { ReactNode } from "react";
import { Input } from "../ui/Input";
import { PersianDatePicker } from "../ui/PersianDatePicker";
import { toFarsiNumber, toWesternDigits } from "../../utils/TofarsiNumber";
import type { EmployeeCreateFormValues } from "./employeeCreateSchema";

type FieldErrors = Record<string, string | undefined>;

type EmployeeFormFieldsProps = {
  values: EmployeeCreateFormValues;
  errors: FieldErrors;
  /** در حالت ویرایش: فقط ایمیل؛ نام کاربری/رمز از صفحه کارکنان */
  hideUserCredentials?: boolean;
  onPersonChange: (
    field: keyof EmployeeCreateFormValues["person"],
    value: string,
  ) => void;
  onUserChange: (
    field: keyof EmployeeCreateFormValues["user"],
    value: string,
  ) => void;
  onEmployeeChange: (
    field: keyof EmployeeCreateFormValues["employee"],
    value: string,
  ) => void;
};

const inputClassName =
  "h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none transition-colors placeholder:text-text-secondary/70 focus:border-primary focus:ring-2 focus:ring-primary/15";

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
      <div className="grid gap-5 md:grid-cols-2">{children}</div>
    </section>
  );
}

function TextField({
  id,
  label,
  hint,
  value,
  error,
  type = "text",
  maxLength,
  inputMode,
  localizeDigits = inputMode === "numeric",
  autoComplete,
  onChange,
}: {
  id: string;
  label: string;
  hint?: string;
  value: string;
  error?: string;
  type?: string;
  maxLength?: number;
  inputMode?: "numeric" | "text" | "email";
  localizeDigits?: boolean;
  autoComplete?: string;
  onChange: (value: string) => void;
}) {
  const errorId = `${id}-error`;

  return (
    <div>
      <label
        htmlFor={id}
        className="mb-2 block text-sm font-medium text-text-primary"
      >
        {label}
      </label>
      {hint ? (
        <p className="mb-2 text-xs leading-5 text-text-secondary">{hint}</p>
      ) : null}
      {type === "date" ? (
        <PersianDatePicker
          id={id}
          name={id}
          value={value}
          onChange={onChange}
          invalid={Boolean(error)}
          describedBy={error ? errorId : undefined}
          className={`${inputClassName} ${
            error ? "border-danger focus:border-danger focus:ring-danger/15" : ""
          }`}
        />
      ) : (
        <Input
          id={id}
          name={id}
          type={type}
          value={localizeDigits ? toFarsiNumber(value) : value}
          maxLength={maxLength}
          inputMode={inputMode}
          autoComplete={autoComplete}
          onChange={(event) =>
            onChange(
              localizeDigits
                ? toWesternDigits(event.currentTarget.value).replace(
                    /[-−]/g,
                    "",
                  )
                : event.currentTarget.value,
            )
          }
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className={`${inputClassName} ${
            error ? "border-danger focus:border-danger focus:ring-danger/15" : ""
          }`}
        />
      )}
      {error && (
        <p id={errorId} className="mt-1.5 text-xs text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function SelectField({
  id,
  label,
  value,
  error,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  error?: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  const errorId = `${id}-error`;

  return (
    <div>
      <label
        htmlFor={id}
        className="mb-2 block text-sm font-medium text-text-primary"
      >
        {label}
      </label>
      <Select
        id={id}
        name={id}
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={`${inputClassName} ${
          error ? "border-danger focus:border-danger focus:ring-danger/15" : ""
        }`}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>
      {error && (
        <p id={errorId} className="mt-1.5 text-xs text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function TextAreaField({
  id,
  label,
  value,
  error,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
}) {
  const errorId = `${id}-error`;

  return (
    <div className="md:col-span-2">
      <label
        htmlFor={id}
        className="mb-2 block text-sm font-medium text-text-primary"
      >
        {label}
      </label>
      <Textarea
        id={id}
        name={id}
        value={value}
        maxLength={10000}
        onChange={(event) => onChange(event.currentTarget.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={`min-h-28 w-full resize-y rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-text-primary outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15 ${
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

export function EmployeeFormFields({
  values,
  errors,
  hideUserCredentials = false,
  onPersonChange,
  onUserChange,
  onEmployeeChange,
}: EmployeeFormFieldsProps) {
  return (
    <div className="space-y-5">
      <FieldGroup
        title="اطلاعات هویتی"
        description="مشخصات فردی کارمند را وارد کنید."
      >
        <TextField
          id="person.firstName"
          label="نام *"
          value={values.person.firstName}
          error={errors["person.firstName"]}
          maxLength={100}
          autoComplete="given-name"
          onChange={(value) => onPersonChange("firstName", value)}
        />
        <TextField
          id="person.lastName"
          label="نام خانوادگی *"
          value={values.person.lastName}
          error={errors["person.lastName"]}
          maxLength={100}
          autoComplete="family-name"
          onChange={(value) => onPersonChange("lastName", value)}
        />
        <TextField
          id="person.fatherName"
          label="نام پدر"
          value={values.person.fatherName}
          error={errors["person.fatherName"]}
          maxLength={100}
          onChange={(value) => onPersonChange("fatherName", value)}
        />
        <TextField
          id="person.nationalCode"
          label="کد ملی"
          value={values.person.nationalCode}
          error={errors["person.nationalCode"]}
          maxLength={10}
          inputMode="numeric"
          onChange={(value) => onPersonChange("nationalCode", value)}
        />
        <TextField
          id="person.birthDate"
          label="تاریخ تولد"
          value={values.person.birthDate}
          error={errors["person.birthDate"]}
          type="date"
          onChange={(value) => onPersonChange("birthDate", value)}
        />
        <TextField
          id="person.phone"
          label="شماره موبایل"
          value={values.person.phone}
          error={errors["person.phone"]}
          maxLength={11}
          inputMode="numeric"
          autoComplete="tel"
          onChange={(value) => onPersonChange("phone", value)}
        />
        <div className="md:col-span-2">
          <TextAreaField
            id="person.description"
            label="توضیحات شخصی"
            value={values.person.description}
            error={errors["person.description"]}
            onChange={(value) => onPersonChange("description", value)}
          />
        </div>
      </FieldGroup>

      <FieldGroup
        title="حساب کاربری"
        description={
          hideUserCredentials
            ? "ایمیل ورود قابل ویرایش است؛ تغییر نام کاربری و گذرواژه از فهرست کارکنان."
            : "این اطلاعات برای ورود کارمند به سامانه استفاده می‌شود."
        }
      >
        {!hideUserCredentials ? (
          <TextField
            id="user.username"
            label="نام کاربری *"
            value={values.user.username}
            error={errors["user.username"]}
            maxLength={100}
            autoComplete="username"
            onChange={(value) => onUserChange("username", value)}
          />
        ) : null}
        <TextField
          id="user.email"
          label="ایمیل *"
          value={values.user.email}
          error={errors["user.email"]}
          type="email"
          maxLength={255}
          inputMode="email"
          autoComplete="email"
          onChange={(value) => onUserChange("email", value)}
        />
        {!hideUserCredentials ? (
          <div className="md:col-span-2">
            <TextField
              id="user.password"
              label="رمز عبور اولیه *"
              value={values.user.password}
              error={errors["user.password"]}
              type="password"
              maxLength={72}
              autoComplete="new-password"
              onChange={(value) => onUserChange("password", value)}
            />
            <p className="mt-1.5 text-xs leading-5 text-text-secondary">
              رمز عبور برای ساخت حساب لازم است و در سامانه ذخیره محلی نمی‌شود.
            </p>
          </div>
        ) : null}
      </FieldGroup>

      <FieldGroup
        title="اطلاعات استخدامی"
        description="ورود همه جزئیات استخدامی اختیاری است؛ موارد نامشخص را خالی بگذارید."
      >
        <TextField
          id="employee.employeeCode"
          label="کد پرسنلی"
          hint="اگر خالی بماند، سیستم کد را خودکار می‌سازد."
          value={values.employee.employeeCode}
          error={errors["employee.employeeCode"]}
          maxLength={100}
          localizeDigits
          onChange={(value) => onEmployeeChange("employeeCode", value)}
        />
        <SelectField
          id="employee.employmentType"
          label="نوع استخدام"
          value={values.employee.employmentType}
          error={errors["employee.employmentType"]}
          options={[
            { value: "", label: "انتخاب نشده" },
            { value: "PERMANENT", label: "دائم" },
            { value: "CONTRACT", label: "قراردادی" },
            { value: "PART_TIME", label: "پاره‌وقت" },
            { value: "INTERN", label: "کارآموز" },
            { value: "OTHER", label: "سایر" },
          ]}
          onChange={(value) => onEmployeeChange("employmentType", value)}
        />
        <SelectField
          id="employee.employmentStatus"
          label="وضعیت اشتغال"
          value={values.employee.employmentStatus}
          error={errors["employee.employmentStatus"]}
          options={[
            { value: "", label: "انتخاب نشده (پیش‌فرض: فعال)" },
            { value: "ACTIVE", label: "فعال" },
            { value: "ON_LEAVE", label: "مرخصی" },
            { value: "TERMINATED", label: "خاتمه همکاری" },
          ]}
          onChange={(value) => onEmployeeChange("employmentStatus", value)}
        />
        <TextField
          id="employee.hireDate"
          label="تاریخ استخدام"
          value={values.employee.hireDate}
          error={errors["employee.hireDate"]}
          type="date"
          onChange={(value) => onEmployeeChange("hireDate", value)}
        />
        <TextField
          id="employee.terminationDate"
          label="تاریخ خاتمه همکاری"
          value={values.employee.terminationDate}
          error={errors["employee.terminationDate"]}
          type="date"
          onChange={(value) => onEmployeeChange("terminationDate", value)}
        />
        <TextField
          id="employee.contractStartDate"
          label="شروع قرارداد"
          value={values.employee.contractStartDate}
          error={errors["employee.contractStartDate"]}
          type="date"
          onChange={(value) => onEmployeeChange("contractStartDate", value)}
        />
        <TextField
          id="employee.contractEndDate"
          label="پایان قرارداد"
          value={values.employee.contractEndDate}
          error={errors["employee.contractEndDate"]}
          type="date"
          onChange={(value) => onEmployeeChange("contractEndDate", value)}
        />
        <TextField
          id="employee.workEmail"
          label="ایمیل کاری"
          value={values.employee.workEmail}
          error={errors["employee.workEmail"]}
          type="email"
          maxLength={255}
          inputMode="email"
          onChange={(value) => onEmployeeChange("workEmail", value)}
        />
        <TextField
          id="employee.workPhone"
          label="تلفن کاری"
          value={values.employee.workPhone}
          error={errors["employee.workPhone"]}
          maxLength={11}
          inputMode="numeric"
          onChange={(value) => onEmployeeChange("workPhone", value)}
        />
      </FieldGroup>
    </div>
  );
}
