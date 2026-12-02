import { useState, type FormEvent } from "react";
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  Pencil,
  Plus,
  Power,
  RotateCcw,
  Search,
  UserPlus,
} from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "../lib/api";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Modal } from "../components/ui/Modal";
import { toFarsiNumber } from "../utils/TofarsiNumber";

type CompanyRegion = "IRAN" | "INTERNATIONAL";
type CompanyRoleCode = "EMPLOYEE" | "COMPANY_ADMIN";

type CompanyFormValues = {
  name: string;
  region: CompanyRegion;
  industry: string;
  subIndustry: string;
  country: string;
  province: string;
  industryStrategicGoals: string;
  industryMission: string;
  industryKpi: string;
  strategicGoals: string;
  mission: string;
  vision: string;
  kpi: string;
  description: string;
};

type CompanyRecord = {
  id: string;
  isActive: boolean;
  createdAt: string;
} & {
  [K in keyof CompanyFormValues]: CompanyFormValues[K] | null;
};

type CompaniesResponse = {
  success: true;
  message: string;
  data: CompanyRecord[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
};

type CompanyAdminFormValues = {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  password: string;
  phone: string;
};

type CompanyUserFormValues = {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  password: string;
  phone: string;
  roleCode: CompanyRoleCode;
};

type ModalMode =
  | "create-company"
  | "edit-company"
  | "create-user"
  | "deactivate-company"
  | null;

const pageSize = 10;

const createEmptyCompanyValues = (): CompanyFormValues => ({
  name: "",
  region: "IRAN",
  industry: "",
  subIndustry: "",
  country: "",
  province: "",
  industryStrategicGoals: "",
  industryMission: "",
  industryKpi: "",
  strategicGoals: "",
  mission: "",
  vision: "",
  kpi: "",
  description: "",
});

const createEmptyAdminValues = (): CompanyAdminFormValues => ({
  firstName: "",
  lastName: "",
  username: "",
  email: "",
  password: "",
  phone: "",
});

const createEmptyUserValues = (): CompanyUserFormValues => ({
  firstName: "",
  lastName: "",
  username: "",
  email: "",
  password: "",
  phone: "",
  roleCode: "EMPLOYEE",
});

const nullableCompanyFields: (keyof CompanyFormValues)[] = [
  "subIndustry",
  "country",
  "province",
  "industryStrategicGoals",
  "industryMission",
  "industryKpi",
  "strategicGoals",
  "mission",
  "vision",
  "kpi",
  "description",
];

const toCompanyPayload = (values: CompanyFormValues) => ({
  name: values.name.trim(),
  region: values.region,
  industry: values.industry.trim(),
  ...Object.fromEntries(
    nullableCompanyFields.map((field) => [
      field,
      values[field].trim() || null,
    ]),
  ),
});

const toCompanyFormValues = (company: CompanyRecord): CompanyFormValues => ({
  name: company.name ?? "",
  region: company.region ?? "IRAN",
  industry: company.industry ?? "",
  subIndustry: company.subIndustry ?? "",
  country: company.country ?? "",
  province: company.province ?? "",
  industryStrategicGoals: company.industryStrategicGoals ?? "",
  industryMission: company.industryMission ?? "",
  industryKpi: company.industryKpi ?? "",
  strategicGoals: company.strategicGoals ?? "",
  mission: company.mission ?? "",
  vision: company.vision ?? "",
  kpi: company.kpi ?? "",
  description: company.description ?? "",
});

type TextFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: "text" | "email" | "password";
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  autoComplete?: string;
};

function TextField({
  id,
  label,
  value,
  onChange,
  type = "text",
  required = false,
  minLength,
  maxLength,
  pattern,
  autoComplete,
}: TextFieldProps) {
  return (
    <label htmlFor={id} className="block min-w-0 space-y-1.5">
      <span className="text-sm font-medium text-text-primary">{label}</span>
      <Input
        id={id}
        type={type}
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
        required={required}
        minLength={minLength}
        maxLength={maxLength}
        pattern={pattern}
        autoComplete={autoComplete}
        className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
      />
    </label>
  );
}

type TextAreaFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  maxLength: number;
};

function TextAreaField({
  id,
  label,
  value,
  onChange,
  maxLength,
}: TextAreaFieldProps) {
  return (
    <label htmlFor={id} className="block min-w-0 space-y-1.5">
      <span className="text-sm font-medium text-text-primary">{label}</span>
      <textarea
        id={id}
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
        maxLength={maxLength}
        rows={3}
        className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
      />
    </label>
  );
}

type CompanyFieldsProps = {
  values: CompanyFormValues;
  onChange: (field: keyof CompanyFormValues, value: string) => void;
  isCreating: boolean;
};

function CompanyFields({ values, onChange, isCreating }: CompanyFieldsProps) {
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          id="company-name"
          label="نام شرکت"
          value={values.name}
          onChange={(value) => onChange("name", value)}
          required
          minLength={isCreating ? 5 : 1}
          maxLength={150}
        />
        <TextField
          id="company-industry"
          label="صنعت"
          value={values.industry}
          onChange={(value) => onChange("industry", value)}
          required
          minLength={isCreating ? 2 : 1}
          maxLength={150}
        />
        <label
          htmlFor="company-region"
          className="block min-w-0 space-y-1.5"
        >
          <span className="text-sm font-medium text-text-primary">
            منطقه فعالیت
          </span>
          <select
            id="company-region"
            value={values.region}
            onChange={(event) =>
              onChange(
                "region",
                event.currentTarget.value === "INTERNATIONAL"
                  ? "INTERNATIONAL"
                  : "IRAN",
              )
            }
            className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
          >
            <option value="IRAN">ایران</option>
            <option value="INTERNATIONAL">بین‌المللی</option>
          </select>
        </label>
        <TextField
          id="company-sub-industry"
          label="زیرصنعت"
          value={values.subIndustry}
          onChange={(value) => onChange("subIndustry", value)}
          maxLength={150}
        />
        <TextField
          id="company-country"
          label="کشور"
          value={values.country}
          onChange={(value) => onChange("country", value)}
          maxLength={100}
        />
        <TextField
          id="company-province"
          label="استان"
          value={values.province}
          onChange={(value) => onChange("province", value)}
          maxLength={100}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextAreaField
          id="company-industry-strategic-goals"
          label="اهداف راهبردی صنعت"
          value={values.industryStrategicGoals}
          onChange={(value) => onChange("industryStrategicGoals", value)}
          maxLength={10000}
        />
        <TextAreaField
          id="company-industry-mission"
          label="ماموریت صنعت"
          value={values.industryMission}
          onChange={(value) => onChange("industryMission", value)}
          maxLength={10000}
        />
        <TextAreaField
          id="company-industry-kpi"
          label="شاخص‌های صنعت"
          value={values.industryKpi}
          onChange={(value) => onChange("industryKpi", value)}
          maxLength={10000}
        />
        <TextAreaField
          id="company-strategic-goals"
          label="اهداف راهبردی"
          value={values.strategicGoals}
          onChange={(value) => onChange("strategicGoals", value)}
          maxLength={10000}
        />
        <TextAreaField
          id="company-mission"
          label="ماموریت"
          value={values.mission}
          onChange={(value) => onChange("mission", value)}
          maxLength={10000}
        />
        <TextAreaField
          id="company-vision"
          label="چشم‌انداز"
          value={values.vision}
          onChange={(value) => onChange("vision", value)}
          maxLength={10000}
        />
        <TextAreaField
          id="company-kpi"
          label="شاخص‌های کلیدی عملکرد"
          value={values.kpi}
          onChange={(value) => onChange("kpi", value)}
          maxLength={10000}
        />
        <TextAreaField
          id="company-description"
          label="توضیحات"
          value={values.description}
          onChange={(value) => onChange("description", value)}
          maxLength={10000}
        />
      </div>
    </div>
  );
}

export function SuperAdminCompaniesPage() {
  const queryClient = useQueryClient();
  const [modalMode, setModalMode] = useState<ModalMode>(null);
  const [selectedCompany, setSelectedCompany] =
    useState<CompanyRecord | null>(null);
  const [companyValues, setCompanyValues] = useState(createEmptyCompanyValues);
  const [adminValues, setAdminValues] = useState(createEmptyAdminValues);
  const [userValues, setUserValues] = useState(createEmptyUserValues);
  const [page, setPage] = useState(1);
  const [searchDraft, setSearchDraft] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"ACTIVE" | "INACTIVE" | "ALL">("ACTIVE");
  const [isSaving, setIsSaving] = useState(false);
  const [isChangingStatus, setIsChangingStatus] = useState(false);
  const [formError, setFormError] = useState("");

  const companiesQuery = useQuery({
    queryKey: ["super-admin", "companies", page, search, status],
    queryFn: async () =>
      (
        await api.get<CompaniesResponse>("/admin/companies", {
          params: { page, limit: pageSize, search, status },
        })
      ).data,
  });

  const openCreateCompany = () => {
    setSelectedCompany(null);
    setCompanyValues(createEmptyCompanyValues());
    setAdminValues(createEmptyAdminValues());
    setFormError("");
    setModalMode("create-company");
  };

  const openEditCompany = (company: CompanyRecord) => {
    setSelectedCompany(company);
    setCompanyValues(toCompanyFormValues(company));
    setFormError("");
    setModalMode("edit-company");
  };

  const openCreateUser = (company: CompanyRecord) => {
    setSelectedCompany(company);
    setUserValues(createEmptyUserValues());
    setFormError("");
    setModalMode("create-user");
  };

  const closeModal = () => {
    if (isSaving || isChangingStatus) return;
    setModalMode(null);
    setSelectedCompany(null);
    setFormError("");
  };

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchDraft.trim());
  };

  const updateCompanyField = (
    field: keyof CompanyFormValues,
    value: string,
  ) => {
    setCompanyValues((current) => ({ ...current, [field]: value }));
  };

  const submitForm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!modalMode || modalMode === "deactivate-company") return;
    setIsSaving(true);
    setFormError("");

    try {
      if (modalMode === "create-company") {
        await api.post("/admin/companies", {
          company: toCompanyPayload(companyValues),
          admin: {
            firstName: adminValues.firstName.trim(),
            lastName: adminValues.lastName.trim(),
            username: adminValues.username.trim(),
            email: adminValues.email.trim(),
            ...(adminValues.phone.trim()
              ? { phone: adminValues.phone.trim() }
              : {}),
          },
        });
        toast.success("شرکت و ادمین اولیه با موفقیت ایجاد شدند.");
        setPage(1);
      } else if (modalMode === "edit-company" && selectedCompany) {
        await api.patch(
          `/admin/companies/${encodeURIComponent(selectedCompany.id)}`,
          toCompanyPayload(companyValues),
        );
        toast.success("اطلاعات شرکت با موفقیت ویرایش شد.");
      } else if (modalMode === "create-user" && selectedCompany) {
        await api.post(
          `/admin/companies/${encodeURIComponent(selectedCompany.id)}/users`,
          {
            person: {
              firstName: userValues.firstName.trim(),
              lastName: userValues.lastName.trim(),
              ...(userValues.phone.trim()
                ? { phone: userValues.phone.trim() }
                : {}),
            },
            user: {
              username: userValues.username.trim(),
              email: userValues.email.trim(),
              password: userValues.password,
            },
            roleCode: userValues.roleCode,
          },
        );
        toast.success("کاربر برای شرکت با موفقیت ساخته شد.");
      }

      await queryClient.invalidateQueries({
        queryKey: ["super-admin", "companies"],
      });
      setModalMode(null);
      setSelectedCompany(null);
    } catch (error) {
      setFormError(
        getApiErrorMessage(error, "عملیات انجام نشد. لطفاً دوباره تلاش کنید."),
      );
    } finally {
      setIsSaving(false);
    }
  };

  const deactivateCompany = async () => {
    if (!selectedCompany) return;
    setIsChangingStatus(true);
    setFormError("");
    try {
      await api.delete(
        `/admin/companies/${encodeURIComponent(selectedCompany.id)}`,
      );
      await queryClient.invalidateQueries({
        queryKey: ["super-admin", "companies"],
      });
      toast.success("شرکت غیرفعال شد؛ اطلاعات آن حذف نشده‌اند.");
      setPage(1);
      setModalMode(null);
      setSelectedCompany(null);
    } catch (error) {
      setFormError(
        getApiErrorMessage(error, "غیرفعال‌سازی شرکت انجام نشد."),
      );
    } finally {
      setIsChangingStatus(false);
    }
  };

  const reactivateCompany = async (company: CompanyRecord) => {
    setIsChangingStatus(true);
    try {
      await api.patch(
        `/admin/companies/${encodeURIComponent(company.id)}/status`,
        { isActive: true },
      );
      await queryClient.invalidateQueries({
        queryKey: ["super-admin", "companies"],
      });
      toast.success("شرکت دوباره فعال شد.");
      setPage(1);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "فعال‌سازی شرکت انجام نشد."));
    } finally {
      setIsChangingStatus(false);
    }
  };

  const pagination = companiesQuery.data?.pagination;
  const totalPages = Math.max(pagination?.totalPages ?? 1, 1);
  const modalTitle =
    modalMode === "create-company"
      ? "ایجاد شرکت"
      : modalMode === "edit-company"
        ? "ویرایش اطلاعات شرکت"
        : modalMode === "create-user"
          ? "ساخت کاربر برای شرکت"
          : "غیرفعال‌سازی شرکت";

  return (
    <section className="mx-auto max-w-7xl space-y-5 pb-8" dir="rtl">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <div>
          <p className="text-sm font-semibold text-primary">مدیریت سامانه</p>
          <h1 className="mt-1 text-xl font-bold text-text-primary">
            مدیریت شرکت‌ها
          </h1>
          <p className="mt-2 text-sm leading-6 text-text-secondary">
            شرکت‌ها و حساب‌های کاربری آن‌ها را مدیریت کنید.
          </p>
        </div>
        <Button
          type="button"
          onClick={openCreateCompany}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-primary/90"
        >
          <Plus className="size-4" aria-hidden="true" />
          ایجاد شرکت
        </Button>
      </header>

      <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <form
            onSubmit={submitSearch}
            className="flex w-full flex-col gap-2 sm:flex-row md:max-w-xl"
          >
            <label htmlFor="company-search" className="sr-only">
              جست‌وجوی شرکت
            </label>
            <div className="relative min-w-0 flex-1">
              <Search
                className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-text-secondary"
                aria-hidden="true"
              />
              <Input
                id="company-search"
                value={searchDraft}
                onChange={(event) => setSearchDraft(event.currentTarget.value)}
                placeholder="نام شرکت، صنعت یا استان"
                maxLength={100}
                className="h-10 w-full rounded-xl border border-border bg-background py-2 pr-9 pl-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
            </div>
            <Button
              type="submit"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border px-4 text-sm font-medium text-text-primary hover:bg-background"
            >
              جست‌وجو
            </Button>
          </form>

          <label className="block space-y-1.5 text-sm font-medium text-text-primary">
            وضعیت شرکت
            <select
              value={status}
              onChange={(event) => {
                const nextStatus = event.currentTarget.value;
                setStatus(
                  nextStatus === "INACTIVE" || nextStatus === "ALL"
                    ? nextStatus
                    : "ACTIVE",
                );
                setPage(1);
              }}
              className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 sm:min-w-40"
            >
              <option value="ACTIVE">فعال</option>
              <option value="INACTIVE">غیرفعال</option>
              <option value="ALL">همه</option>
            </select>
          </label>
        </div>

        {companiesQuery.isLoading ? (
          <div
            className="flex min-h-48 items-center justify-center gap-2 text-sm text-text-secondary"
            role="status"
          >
            <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
            در حال دریافت فهرست شرکت‌ها...
          </div>
        ) : companiesQuery.isError ? (
          <div className="mt-4 rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger" role="alert">
            {getApiErrorMessage(
              companiesQuery.error,
              "دریافت فهرست شرکت‌ها انجام نشد.",
            )}
          </div>
        ) : companiesQuery.data?.data.length ? (
          <>
            <div className="mt-5 overflow-x-auto rounded-xl border border-border">
              <table className="w-full min-w-[760px] border-collapse text-right text-sm">
                <thead className="bg-background text-text-secondary">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">
                      شرکت
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      منطقه
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      وضعیت
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      تاریخ ایجاد
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      عملیات
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {companiesQuery.data.data.map((company) => (
                    <tr key={company.id} className="text-text-primary">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary">
                            <Building2 className="size-4" aria-hidden="true" />
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate font-semibold">
                              {company.name}
                            </span>
                            <span className="mt-1 block text-xs text-text-secondary">
                              {company.industry}
                              {company.subIndustry
                                ? ` · ${company.subIndustry}`
                                : ""}
                            </span>
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-text-secondary">
                        {company.region === "INTERNATIONAL"
                          ? "بین‌المللی"
                          : "ایران"}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                            company.isActive
                              ? "bg-success/10 text-success"
                              : "bg-text-secondary/10 text-text-secondary"
                          }`}
                        >
                          {company.isActive ? "فعال" : "غیرفعال"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-text-secondary">
                        {toFarsiNumber(
                          new Intl.DateTimeFormat("fa-IR").format(
                            new Date(company.createdAt),
                          ),
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            onClick={() => openEditCompany(company)}
                            className="inline-flex size-9 items-center justify-center rounded-lg text-text-secondary hover:bg-primary-light hover:text-primary"
                            aria-label={`ویرایش ${company.name}`}
                            title="ویرایش شرکت"
                          >
                            <Pencil className="size-4" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            onClick={() => openCreateUser(company)}
                            disabled={!company.isActive || isChangingStatus}
                            className="inline-flex size-9 items-center justify-center rounded-lg text-text-secondary hover:bg-primary-light hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
                            aria-label={`ساخت کاربر برای ${company.name}`}
                            title="ساخت کاربر یا ادمین"
                          >
                            <UserPlus className="size-4" aria-hidden="true" />
                          </Button>
                          {company.isActive ? (
                            <Button
                              type="button"
                              onClick={() => {
                                setSelectedCompany(company);
                                setFormError("");
                                setModalMode("deactivate-company");
                              }}
                              disabled={isChangingStatus}
                              className="inline-flex size-9 items-center justify-center rounded-lg text-danger hover:bg-danger/10 disabled:opacity-40"
                              aria-label={`غیرفعال‌سازی ${company.name}`}
                              title="غیرفعال‌سازی شرکت"
                            >
                              <Power className="size-4" aria-hidden="true" />
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              onClick={() => void reactivateCompany(company)}
                              disabled={isChangingStatus}
                              className="inline-flex size-9 items-center justify-center rounded-lg text-success hover:bg-success/10 disabled:opacity-40"
                              aria-label={`فعال‌سازی ${company.name}`}
                              title="فعال‌سازی دوباره"
                            >
                              <RotateCcw
                                className="size-4"
                                aria-hidden="true"
                              />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-text-secondary">
              <p>
                {toFarsiNumber(pagination?.total ?? 0)} شرکت · صفحه{" "}
                {toFarsiNumber(pagination?.page ?? page)} از{" "}
                {toFarsiNumber(totalPages)}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  onClick={() => setPage((current) => Math.max(current - 1, 1))}
                  disabled={!pagination?.hasPreviousPage}
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-border px-3 text-text-primary hover:bg-background disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronRight className="size-4" aria-hidden="true" />
                  قبلی
                </Button>
                <Button
                  type="button"
                  onClick={() => setPage((current) => current + 1)}
                  disabled={!pagination?.hasNextPage}
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-border px-3 text-text-primary hover:bg-background disabled:cursor-not-allowed disabled:opacity-40"
                >
                  بعدی
                  <ChevronLeft className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div
            className="mt-5 flex min-h-48 flex-col items-center justify-center rounded-xl border border-dashed border-border px-4 text-center"
            role="status"
          >
            <Building2
              className="size-8 text-text-secondary/60"
              aria-hidden="true"
            />
            <p className="mt-3 font-semibold text-text-primary">
              شرکتی پیدا نشد
            </p>
            <p className="mt-1 text-sm text-text-secondary">
              جست‌وجو یا فیلتر وضعیت را تغییر دهید، یا شرکت جدیدی بسازید.
            </p>
          </div>
        )}
      </section>

      <Modal
        isOpen={Boolean(modalMode)}
        title={modalTitle}
        description={
          modalMode === "create-company"
            ? "اطلاعات شرکت و ادمین اولیه را وارد کنید."
            : modalMode === "create-user"
              ? `حساب جدید برای شرکت «${selectedCompany?.name ?? ""}» بسازید.`
              : modalMode === "deactivate-company"
                ? `شرکت «${selectedCompany?.name ?? ""}» غیرفعال می‌شود، اما اطلاعات و کاربران آن حذف نخواهند شد.`
                : undefined
        }
        onClose={closeModal}
        closeDisabled={isSaving || isChangingStatus}
        size="lg"
        footer={
          modalMode === "deactivate-company" ? (
            <>
              <Button
                type="button"
                onClick={closeModal}
                disabled={isChangingStatus}
                className="h-10 rounded-xl border border-border px-4 text-sm font-medium text-text-secondary hover:bg-background disabled:opacity-50"
              >
                انصراف
              </Button>
              <Button
                type="button"
                onClick={() => void deactivateCompany()}
                disabled={isChangingStatus}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-danger px-4 text-sm font-semibold text-white hover:bg-danger/90 disabled:opacity-50"
              >
                {isChangingStatus && (
                  <LoaderCircle className="size-4 animate-spin" aria-hidden />
                )}
                غیرفعال‌سازی
              </Button>
            </>
          ) : (
            <>
              <Button
                type="button"
                onClick={closeModal}
                disabled={isSaving}
                className="h-10 rounded-xl border border-border px-4 text-sm font-medium text-text-secondary hover:bg-background disabled:opacity-50"
              >
                انصراف
              </Button>
              <Button
                type="submit"
                form="super-admin-company-form"
                disabled={isSaving}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-50"
              >
                {isSaving && (
                  <LoaderCircle className="size-4 animate-spin" aria-hidden />
                )}
                {isSaving ? "در حال ذخیره..." : "ذخیره"}
              </Button>
            </>
          )
        }
      >
        {modalMode === "deactivate-company" ? (
          <div className="space-y-3">
            <p className="text-sm leading-6 text-text-secondary">
              کاربران شرکت دیگر به امکانات سازمانی آن دسترسی نخواهند داشت.
              می‌توانید شرکت را بعداً دوباره فعال کنید.
            </p>
            {formError && (
              <p className="text-sm text-danger" role="alert">
                {formError}
              </p>
            )}
          </div>
        ) : (
          <form
            id="super-admin-company-form"
            onSubmit={(event) => void submitForm(event)}
            className="space-y-5"
          >
            {modalMode === "create-user" ? (
              <div className="space-y-4">
                <label className="block space-y-1.5">
                  <span className="text-sm font-medium text-text-primary">
                    نقش کاربر
                  </span>
                  <select
                    value={userValues.roleCode}
                    onChange={(event) =>
                      setUserValues((current) => ({
                        ...current,
                        roleCode:
                          event.currentTarget.value === "COMPANY_ADMIN"
                            ? "COMPANY_ADMIN"
                            : "EMPLOYEE",
                      }))
                    }
                    className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                  >
                    <option value="EMPLOYEE">کاربر عادی</option>
                    <option value="COMPANY_ADMIN">ادمین شرکت</option>
                  </select>
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField
                    id="user-first-name"
                    label="نام"
                    value={userValues.firstName}
                    onChange={(value) =>
                      setUserValues((current) => ({
                        ...current,
                        firstName: value,
                      }))
                    }
                    required
                    maxLength={100}
                    autoComplete="given-name"
                  />
                  <TextField
                    id="user-last-name"
                    label="نام خانوادگی"
                    value={userValues.lastName}
                    onChange={(value) =>
                      setUserValues((current) => ({
                        ...current,
                        lastName: value,
                      }))
                    }
                    required
                    maxLength={100}
                    autoComplete="family-name"
                  />
                  <TextField
                    id="user-username"
                    label="نام کاربری"
                    value={userValues.username}
                    onChange={(value) =>
                      setUserValues((current) => ({
                        ...current,
                        username: value,
                      }))
                    }
                    required
                    minLength={3}
                    maxLength={100}
                    pattern="[A-Za-z0-9._-]+"
                    autoComplete="username"
                  />
                  <TextField
                    id="user-email"
                    label="ایمیل"
                    type="email"
                    value={userValues.email}
                    onChange={(value) =>
                      setUserValues((current) => ({
                        ...current,
                        email: value,
                      }))
                    }
                    required
                    maxLength={255}
                    autoComplete="email"
                  />
                  <TextField
                    id="user-password"
                    label="گذرواژه اولیه"
                    type="password"
                    value={userValues.password}
                    onChange={(value) =>
                      setUserValues((current) => ({
                        ...current,
                        password: value,
                      }))
                    }
                    required
                    minLength={5}
                    maxLength={20}
                    autoComplete="new-password"
                  />
                  <TextField
                    id="user-phone"
                    label="شماره همراه (اختیاری)"
                    value={userValues.phone}
                    onChange={(value) =>
                      setUserValues((current) => ({
                        ...current,
                        phone: value,
                      }))
                    }
                    pattern="09[0-9]{9}"
                    maxLength={11}
                    autoComplete="tel"
                  />
                </div>
              </div>
            ) : (
              <>
                <div>
                  <h3 className="mb-3 text-sm font-bold text-text-primary">
                    اطلاعات شرکت
                  </h3>
                  <CompanyFields
                    values={companyValues}
                    onChange={updateCompanyField}
                    isCreating={modalMode === "create-company"}
                  />
                </div>
                {modalMode === "create-company" && (
                  <div className="border-t border-border pt-5">
                    <h3 className="mb-3 text-sm font-bold text-text-primary">
                      ادمین اولیه شرکت
                    </h3>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <TextField
                        id="admin-first-name"
                        label="نام"
                        value={adminValues.firstName}
                        onChange={(value) =>
                          setAdminValues((current) => ({
                            ...current,
                            firstName: value,
                          }))
                        }
                        required
                        maxLength={100}
                        autoComplete="given-name"
                      />
                      <TextField
                        id="admin-last-name"
                        label="نام خانوادگی"
                        value={adminValues.lastName}
                        onChange={(value) =>
                          setAdminValues((current) => ({
                            ...current,
                            lastName: value,
                          }))
                        }
                        required
                        maxLength={100}
                        autoComplete="family-name"
                      />
                      <TextField
                        id="admin-username"
                        label="نام کاربری"
                        value={adminValues.username}
                        onChange={(value) =>
                          setAdminValues((current) => ({
                            ...current,
                            username: value,
                          }))
                        }
                        required
                        minLength={3}
                        maxLength={100}
                        pattern="[A-Za-z0-9._-]+"
                        autoComplete="username"
                      />
                      <TextField
                        id="admin-email"
                        label="ایمیل"
                        type="email"
                        value={adminValues.email}
                        onChange={(value) =>
                          setAdminValues((current) => ({
                            ...current,
                            email: value,
                          }))
                        }
                        required
                        maxLength={255}
                        autoComplete="email"
                      />
                      <TextField
                        id="admin-password"
                        label="گذرواژه اولیه"
                        type="password"
                        value={adminValues.password}
                        onChange={(value) =>
                          setAdminValues((current) => ({
                            ...current,
                            password: value,
                          }))
                        }
                        required
                        minLength={5}
                        maxLength={20}
                        autoComplete="new-password"
                      />
                      <TextField
                        id="admin-phone"
                        label="شماره همراه (اختیاری)"
                        value={adminValues.phone}
                        onChange={(value) =>
                          setAdminValues((current) => ({
                            ...current,
                            phone: value,
                          }))
                        }
                        pattern="09[0-9]{9}"
                        maxLength={11}
                        autoComplete="tel"
                      />
                    </div>
                  </div>
                )}
              </>
            )}
            {formError && (
              <p className="text-sm leading-6 text-danger" role="alert">
                {formError}
              </p>
            )}
          </form>
        )}
      </Modal>
    </section>
  );
}
