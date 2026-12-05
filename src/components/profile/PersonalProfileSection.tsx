import { useEffect, useState, type FormEvent } from "react";
import { LoaderCircle, Save } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "../../auth/auth-context";
import { api, getApiErrorMessage } from "../../lib/api";
import {
  personBasicProfileQueryKey,
  personBasicProfileQueryOptions,
} from "./personProfileQuery";
import { Button } from "../ui/Button";
import { PersianDatePicker } from "../ui/PersianDatePicker";
import { PersonPerformanceSection } from "./PersonPerformanceSection";
import { PersonCompetenciesSection } from "./PersonCompetenciesSection";
import { PersonExperienceSection } from "./PersonExperienceSection";
import { PersonEducationSection } from "./PersonEducationSection";
import { PersonTrainingSection } from "./PersonTrainingSection";
import { formatPersianDate } from "../../utils/persianDate";
import { toFarsiNumber, toWesternDigits } from "../../utils/TofarsiNumber";

type PersonBasicProfile = {
  id: string;
  firstName: string;
  lastName: string;
  fatherName: string | null;
  nationalCode: string | null;
  birthDate: string | null;
  phone: string | null;
  description: string | null;
  resume: string | null;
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
  description: string;
  resume: string;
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
  description: "",
  resume: "",
};

function toValues(profile: PersonBasicProfile): PersonBasicValues {
  return {
    firstName: profile.firstName ?? "",
    lastName: profile.lastName ?? "",
    fatherName: profile.fatherName ?? "",
    nationalCode: profile.nationalCode ?? "",
    birthDate: profile.birthDate ?? "",
    phone: profile.phone ?? "",
    description: profile.description ?? "",
    resume: profile.resume ?? "",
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
    description: nullableText(values.description),
    resume: nullableText(values.resume),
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

function PersonBasicProfileForm({
  showEmploymentInfo,
}: {
  showEmploymentInfo: boolean;
}) {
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
    <div id="person-basic-panel" role="tabpanel" className="space-y-5">
      <form
        className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6"
        onSubmit={(event) => void handleSubmit(event)}
      >
        <div className="mb-5">
          <h2 className="text-lg font-bold text-text-primary">پروفایل شخصی</h2>
          <p className="mt-1 text-sm leading-6 text-text-secondary">
            اطلاعات از پروفایل پرسنلی دریافت و از همین بخش ویرایش می‌شود.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium text-text-primary">
            نام
            <input
              required
              maxLength={100}
              className={fieldClassName}
              value={values.firstName}
              onChange={(event) => updateValue("firstName", event.target.value)}
            />
          </label>
          <label className="text-sm font-medium text-text-primary">
            نام خانوادگی
            <input
              required
              maxLength={100}
              className={fieldClassName}
              value={values.lastName}
              onChange={(event) => updateValue("lastName", event.target.value)}
            />
          </label>
          <label className="text-sm font-medium text-text-primary">
            نام پدر
            <input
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
            <input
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
            شماره تماس
            <input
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
            <textarea
              maxLength={10000}
              rows={3}
              className={fieldClassName}
              value={values.description}
              onChange={(event) =>
                updateValue("description", event.target.value)
              }
            />
          </label>
          <label className="text-sm font-medium text-text-primary sm:col-span-2">
            رزومه (متن)
            <textarea
              maxLength={10000}
              rows={4}
              className={fieldClassName}
              value={values.resume}
              onChange={(event) => updateValue("resume", event.target.value)}
            />
          </label>
        </div>

        {saveError && (
          <p className="mt-4 text-sm leading-6 text-danger" role="alert">
            {saveError}
          </p>
        )}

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

      {showEmploymentInfo && (
        <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
          <h2 className="mb-4 text-lg font-bold text-text-primary">
            اطلاعات استخدامی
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
      )}
    </div>
  );
}

export function PersonalProfileSection({
  activeTab,
  onTabChange,
}: {
  activeTab: "basic" | "performance" | "competencies";
  onTabChange: (tab: "basic" | "performance" | "competencies") => void;
}) {
  const { hasAnyRole } = useAuth();
  const showEmploymentInfo = !hasAnyRole(["COMPANY_ADMIN"]);

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <p className="text-sm font-semibold text-primary">پروفایل شخص</p>
        <h2 className="mt-1 text-lg font-bold text-text-primary">
          اطلاعات و خوداظهاری کارمند
        </h2>
        <p className="mt-2 text-sm leading-6 text-text-secondary">
          سوابق شغلی خارج از شرکت، دستاوردهای عملکردی و خودارزیابی شایستگی اینجا
          ثبت می‌شود. شغل و پست سازمانی در تب‌های جدا فقط برای مشاهدهٔ انتظارات
          سازمان است.
        </p>
      </header>
      <div
        className="flex flex-wrap gap-2 rounded-2xl border border-border bg-surface p-2"
        role="tablist"
        aria-label="بخش‌های پروفایل شخصی"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "basic"}
          aria-controls="person-basic-panel"
          onClick={() => onTabChange("basic")}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === "basic"
              ? "bg-primary text-white"
              : "text-text-secondary hover:bg-primary-light/60"
          }`}
        >
          اطلاعات پایه
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "performance"}
          aria-controls="person-performance-panel"
          onClick={() => onTabChange("performance")}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === "performance"
              ? "bg-primary text-white"
              : "text-text-secondary hover:bg-primary-light/60"
          }`}
        >
          عملکرد
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "competencies"}
          aria-controls="person-competencies-panel"
          onClick={() => onTabChange("competencies")}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === "competencies"
              ? "bg-primary text-white"
              : "text-text-secondary hover:bg-primary-light/60"
          }`}
        >
          شایستگی
        </button>
      </div>

      {activeTab === "basic" ? (
        <div id="person-basic-panel" role="tabpanel">
          <PersonBasicProfileForm showEmploymentInfo={showEmploymentInfo} />
          <div className="mt-5 space-y-5">
            <PersonExperienceSection />
            <PersonEducationSection />
            <PersonTrainingSection />
          </div>
        </div>
      ) : null}
      {activeTab === "performance" ? (
        <div id="person-performance-panel" role="tabpanel">
          <PersonPerformanceSection />
        </div>
      ) : null}
      {activeTab === "competencies" ? (
        <div id="person-competencies-panel" role="tabpanel" className="space-y-5">
          <PersonCompetenciesSection />
          <p className="text-sm leading-6 text-text-secondary">
            مهارت‌ها و تسلط‌ها از بانک شایستگی در خودارزیابی بالا ثبت می‌شوند؛
            انتظارات رسمی سازمان در تب «جایگاه» و نمای کلی دیده می‌شوند.
          </p>
        </div>
      ) : null}
    </section>
  );
}
