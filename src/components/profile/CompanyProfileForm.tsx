import { useEffect, useState, type FormEvent } from "react";
import * as yup from "yup";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Save, LoaderCircle } from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import {
  companyProfileQueryKey,
  companyProfileQueryOptions,
} from "./personProfileQuery";
import { Button } from "../ui/Button";
import { CompanyProfileFields } from "./CompanyProfileFields";
import { ProfileEntityContentOverview } from "./ProfileEntityContentOverview";
import {
  companyProfileSchema,
  type CompanyProfile,
  type CompanyProfileFormValues,
} from "./companyProfileSchema";

type CompanyProfileResponse = {
  success: true;
  data: CompanyProfile & { id: string };
  message: string;
};

type FieldErrors = Record<string, string | undefined>;

const emptyValues: CompanyProfileFormValues = {
  name: "",
  region: "IRAN",
  industry: "",
  subIndustry: "",
  industryStrategicGoals: "",
  industryMission: "",
  industryKpi: "",
  strategicGoals: "",
  mission: "",
  vision: "",
  kpi: "",
  description: "",
};

function toFormValues(profile: CompanyProfile): CompanyProfileFormValues {
  return {
    name: profile.name ?? "",
    region: profile.region ?? "IRAN",
    industry: profile.industry ?? "",
    subIndustry: profile.subIndustry ?? "",
    industryStrategicGoals: profile.industryStrategicGoals ?? "",
    industryMission: profile.industryMission ?? "",
    industryKpi: profile.industryKpi ?? "",
    strategicGoals: profile.strategicGoals ?? "",
    mission: profile.mission ?? "",
    vision: profile.vision ?? "",
    kpi: profile.kpi ?? "",
    description: profile.description ?? "",
  };
}

function toRequestBody(values: CompanyProfileFormValues): CompanyProfile {
  const nullableValue = (value: string) => value.trim() || null;

  return {
    name: values.name.trim(),
    region: values.region,
    industry: values.industry.trim(),
    subIndustry: nullableValue(values.subIndustry),
    industryStrategicGoals: nullableValue(values.industryStrategicGoals),
    industryMission: nullableValue(values.industryMission),
    industryKpi: nullableValue(values.industryKpi),
    strategicGoals: nullableValue(values.strategicGoals),
    mission: nullableValue(values.mission),
    vision: nullableValue(values.vision),
    kpi: nullableValue(values.kpi),
    description: nullableValue(values.description),
  };
}

export function CompanyProfileForm() {
  const queryClient = useQueryClient();
  const profileQuery = useQuery(companyProfileQueryOptions());
  const isLoading = profileQuery.isLoading;
  const [values, setValues] = useState(emptyValues);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [activeTab, setActiveTab] = useState<
    "basic" | "performance" | "competencies"
  >("basic");
  const companyId = profileQuery.data?.data.id ?? "";

  useEffect(() => {
    if (profileQuery.data?.data) {
      setValues(toFormValues(profileQuery.data.data));
    }
  }, [profileQuery.data]);

  const updateValue = (field: keyof CompanyProfileFormValues, value: string) => {
    setValues((current) => {
      if (field === "region") {
        if (value !== "IRAN" && value !== "INTERNATIONAL") {
          return current;
        }

        return { ...current, region: value };
      }

      return { ...current, [field]: value };
    });
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    setSaveError("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFieldErrors({});
    setSaveError("");

    try {
      await companyProfileSchema.validate(values, { abortEarly: false });
      setIsSaving(true);
      const { data } = await api.patch<CompanyProfileResponse>(
        "/company/profile",
        toRequestBody(values),
      );
      queryClient.setQueryData(companyProfileQueryKey, data);
      setValues(toFormValues(data.data));
      toast.success("اطلاعات شرکت با موفقیت ذخیره شد.");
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
        setSaveError(
          getApiErrorMessage(error, "ذخیره اطلاعات شرکت انجام نشد."),
        );
      }
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div
        className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-text-secondary"
        role="status"
      >
        در حال دریافت اطلاعات شرکت...
      </div>
    );
  }

  if (profileQuery.isError) {
    return (
      <div className="rounded-2xl border border-danger/30 bg-surface p-6">
        <p className="text-sm leading-6 text-danger" role="alert">
          {getApiErrorMessage(
            profileQuery.error,
            "دریافت اطلاعات شرکت انجام نشد. دوباره تلاش کنید.",
          )}
        </p>
      </div>
    );
  }

  return (
    <section
      id="company-profile-panel"
      role="tabpanel"
      className="space-y-5"
      aria-label="پروفایل شرکتی"
    >
      <div className="flex flex-wrap gap-2 rounded-2xl border border-border bg-surface p-2" role="tablist" aria-label="بخش‌های پروفایل شرکت">
        {([
          ["basic", "اطلاعات پایه"],
          ["performance", "عملکرد"],
          ["competencies", "شایستگی"],
        ] as const).map(([tab, label]) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={activeTab === tab}
            onClick={() => setActiveTab(tab)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold ${
              activeTab === tab
                ? "bg-primary text-white"
                : "text-text-secondary hover:bg-primary-light/60"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === "basic" ? (
        <div role="tabpanel" className="space-y-5">
          <div>
            <h2 className="text-lg font-bold text-text-primary">اطلاعات شرکت</h2>
            <p className="mt-1 text-sm leading-6 text-text-secondary">
              اطلاعات پایه و راهبردهای شرکت را ثبت یا ویرایش کنید.
            </p>
          </div>
          <form className="space-y-5" onSubmit={handleSubmit} noValidate>
            <CompanyProfileFields
              values={values}
              errors={fieldErrors}
              onValueChange={updateValue}
            />
            {saveError && (
              <p
                className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm leading-6 text-danger"
                role="alert"
              >
                {saveError}
              </p>
            )}
            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={isSaving}
                className="flex h-11 min-w-40 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSaving ? (
                  <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Save className="size-4" aria-hidden="true" />
                )}
                {isSaving ? "در حال ذخیره..." : "ذخیره تغییرات"}
              </Button>
            </div>
          </form>
        </div>
      ) : companyId ? (
        <ProfileEntityContentOverview
          companyId={companyId}
          scope="COMPANY"
          entityId={companyId}
          kind={activeTab}
        />
      ) : (
        <p className="text-sm text-text-secondary" role="alert">
          شرکت فعال برای نمایش اطلاعات پیدا نشد.
        </p>
      )}
    </section>
  );
}
