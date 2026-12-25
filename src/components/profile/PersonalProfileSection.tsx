import { Input } from "../ui/Input";
import { Textarea } from "../ui/Textarea";
import { useEffect, useState, type FormEvent } from "react";
import { LoaderCircle, Save } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "../../lib/api";
import {
  personBasicProfileQueryKey,
  personBasicProfileQueryOptions,
} from "./personProfileQuery";
import { Button } from "../ui/Button";
import { PersianDatePicker } from "../ui/PersianDatePicker";
import { PersonExperienceSection } from "./PersonExperienceSection";
import { PersonEducationSection } from "./PersonEducationSection";
import { PersonTrainingSection } from "./PersonTrainingSection";
import { PersonResumeUpload } from "./PersonResumeUpload";
import { formatPersianDate } from "../../utils/persianDate";
import { toFarsiNumber, toWesternDigits } from "../../utils/TofarsiNumber";

type PersonBasicProfile = {
  id: string;
  email: string | null;
  firstName: string;
  lastName: string;
  fatherName: string | null;
  nationalCode: string | null;
  birthDate: string | null;
  phone: string | null;
  description: string | null;
  resumeFile: { url: string; key?: string } | null;
  employeeCode: string | null;
  employmentType: string | null;
  employmentStatus: string;
  hireDate: string | null;
  terminationDate: string | null;
  contractStartDate: string | null;
  contractEndDate: string | null;
};

type PersonBasicValues = {
  firstName: string;
  lastName: string;
  fatherName: string;
  nationalCode: string;
  birthDate: string;
  phone: string;
  email: string;
  description: string;
};

type PersonBasicResponse = {
  success: true;
  data: PersonBasicProfile;
  message: string;
};

const emptyValues: PersonBasicValues = {
  firstName: "",
  lastName: "",
  fatherName: "",
  nationalCode: "",
  birthDate: "",
  phone: "",
  email: "",
  description: "",
};

function toValues(profile: PersonBasicProfile): PersonBasicValues {
  return {
    firstName: profile.firstName ?? "",
    lastName: profile.lastName ?? "",
    fatherName: profile.fatherName ?? "",
    nationalCode: profile.nationalCode ?? "",
    birthDate: profile.birthDate ?? "",
    phone: profile.phone ?? "",
    email: profile.email ?? "",
    description: profile.description ?? "",
  };
}

function toPayload(values: PersonBasicValues) {
  const nullableText = (value: string) => value.trim() || null;

  return {
    firstName: values.firstName.trim(),
    lastName: values.lastName.trim(),
    fatherName: nullableText(values.fatherName),
    nationalCode: nullableText(values.nationalCode),
    birthDate: values.birthDate || null,
    phone: nullableText(values.phone),
    email: values.email.trim(),
    description: nullableText(values.description),
  };
}

const fieldClassName =
  "mt-2 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-text-primary outline-none focus:border-primary";

function ReadOnlyValue({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-background p-4">
      <dt className="text-xs font-medium text-text-secondary">{label}</dt>
      <dd className="mt-2 break-words text-sm font-semibold text-text-primary">
        {toFarsiNumber(value) || "ثبت نشده"}
      </dd>
    </div>
  );
}

function formatEmploymentType(value: string | null) {
  const labels: Record<string, string> = {
    PERMANENT: "دائم",
    CONTRACT: "قراردادی",
    PART_TIME: "پاره‌وقت",
    INTERN: "کارآموز",
    OTHER: "سایر",
  };

  return value ? (labels[value] ?? value) : "";
}

function formatEmploymentStatus(value: string) {
  const labels: Record<string, string> = {
    ACTIVE: "فعال",
    ON_LEAVE: "مرخصی",
    TERMINATED: "خاتمه همکاری",
  };

  return labels[value] ?? value;
}

export function PersonalProfileSection() {
  const queryClient = useQueryClient();
  const profileQuery = useQuery(personBasicProfileQueryOptions());
  const profile = profileQuery.data?.data ?? null;
  const [values, setValues] = useState(emptyValues);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    if (profile) {
      setValues(toValues(profile));
    }
  }, [profile]);

  const updateValue = (field: keyof PersonBasicValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setSaveError("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaveError("");
    setIsSaving(true);

    try {
      const { data } = await api.patch<PersonBasicResponse>(
        "/me/profile/person/basic",
        toPayload(values),
      );
      queryClient.setQueryData(personBasicProfileQueryKey, data);
      setValues(toValues(data.data));
      toast.success("اطلاعات شخصی با موفقیت ذخیره شد.");
    } catch (error) {
      setSaveError(getApiErrorMessage(error, "ذخیره اطلاعات شخصی انجام نشد."));
    } finally {
      setIsSaving(false);
    }
  };

  if (profileQuery.isLoading) {
    return (
      <div
        className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-text-secondary"
        role="status"
      >
        در حال دریافت اطلاعات شخصی...
      </div>
    );
  }

  if (profileQuery.isError) {
    return (
      <div className="rounded-2xl border border-danger/30 bg-surface p-6">
        <p className="text-sm leading-6 text-danger" role="alert">
          {getApiErrorMessage(
            profileQuery.error,
            "دریافت اطلاعات شخصی انجام نشد. دوباره تلاش کنید.",
          )}
        </p>
      </div>
    );
  }

  if (!profile) {
    return null;
  }

  return (
    <section className="space-y-5" dir="rtl">
      <form
        className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6"
        onSubmit={(event) => void handleSubmit(event)}
      >
        <div className="mb-5">
          <h2 className="text-lg font-bold text-text-primary">اطلاعات پایه</h2>
          <p className="mt-1 text-sm leading-6 text-text-secondary">
            نام، تماس و توضیحات شخصی را ویرایش کنید.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium text-text-primary">
            نام
            <Input
              required
              maxLength={100}
              className={fieldClassName}
              value={values.firstName}
              onChange={(event) => updateValue("firstName", event.target.value)}
            />
          </label>
          <label className="text-sm font-medium text-text-primary">
            نام خانوادگی
            <Input
              required
              maxLength={100}
              className={fieldClassName}
              value={values.lastName}
              onChange={(event) => updateValue("lastName", event.target.value)}
            />
          </label>
          <label className="text-sm font-medium text-text-primary">
            نام پدر
            <Input
              maxLength={100}
              className={fieldClassName}
              value={values.fatherName}
              onChange={(event) =>
                updateValue("fatherName", event.target.value)
              }
            />
          </label>
          <label className="text-sm font-medium text-text-primary">
            کد ملی
            <Input
              inputMode="numeric"
              pattern="[0-9۰-۹٠-٩]{10}"
              maxLength={10}
              className={fieldClassName}
              value={toFarsiNumber(values.nationalCode)}
              onChange={(event) =>
                updateValue(
                  "nationalCode",
                  toWesternDigits(event.target.value).replace(/[-−]/g, ""),
                )
              }
            />
          </label>
          <label className="text-sm font-medium text-text-primary">
            تاریخ تولد
            <PersianDatePicker
              className={fieldClassName}
              value={values.birthDate}
              onChange={(value) => updateValue("birthDate", value)}
            />
          </label>
          <label className="text-sm font-medium text-text-primary">
            ایمیل ورود
            <Input
              type="email"
              required
              maxLength={255}
              autoComplete="email"
              className={fieldClassName}
              value={values.email}
              onChange={(event) => updateValue("email", event.target.value)}
            />
          </label>
          <label className="text-sm font-medium text-text-primary">
            شماره تماس
            <Input
              type="tel"
              inputMode="numeric"
              pattern="[0۰٠][9۹٩][0-9۰-۹٠-٩]{9}"
              maxLength={11}
              className={fieldClassName}
              value={toFarsiNumber(values.phone)}
              onChange={(event) =>
                updateValue(
                  "phone",
                  toWesternDigits(event.target.value).replace(/[-−]/g, ""),
                )
              }
            />
          </label>
          <label className="text-sm font-medium text-text-primary sm:col-span-2">
            توضیحات
            <Textarea
              maxLength={10000}
              rows={3}
              className={fieldClassName}
              value={values.description}
              onChange={(event) =>
                updateValue("description", event.target.value)
              }
            />
          </label>
        </div>

        {saveError ? (
          <p className="mt-4 text-sm leading-6 text-danger" role="alert">
            {saveError}
          </p>
        ) : null}

        <div className="mt-5 flex justify-end">
          <Button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving ? (
              <LoaderCircle
                aria-hidden="true"
                className="size-4 animate-spin"
              />
            ) : (
              <Save aria-hidden="true" className="size-4" />
            )}
            {isSaving ? "در حال ذخیره..." : "ذخیره اطلاعات"}
          </Button>
        </div>
      </form>

      <PersonResumeUpload resumeFile={profile.resumeFile} />

      <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <h2 className="mb-4 text-lg font-bold text-text-primary">
          اطلاعات استخدامی (فقط مشاهده)
        </h2>
        <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <ReadOnlyValue
            label="کد پرسنلی"
            value={profile.employeeCode ?? ""}
          />
          <ReadOnlyValue
            label="وضعیت همکاری"
            value={formatEmploymentStatus(profile.employmentStatus)}
          />
          <ReadOnlyValue
            label="نوع استخدام"
            value={formatEmploymentType(profile.employmentType)}
          />
          <ReadOnlyValue
            label="تاریخ استخدام"
            value={formatPersianDate(profile.hireDate)}
          />
          <ReadOnlyValue
            label="تاریخ خاتمه همکاری"
            value={formatPersianDate(profile.terminationDate)}
          />
          <ReadOnlyValue
            label="شروع قرارداد"
            value={formatPersianDate(profile.contractStartDate)}
          />
          <ReadOnlyValue
            label="پایان قرارداد"
            value={formatPersianDate(profile.contractEndDate)}
          />
        </dl>
      </section>

      <div className="space-y-5">
        <PersonExperienceSection />
        <PersonEducationSection />
        <PersonTrainingSection />
      </div>
    </section>
  );
}