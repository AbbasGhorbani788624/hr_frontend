import { Textarea } from "../components/ui/Textarea";
import { Select } from "../components/ui/Select";
import { useState, type FormEvent } from "react";
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Eye,
  LoaderCircle,
  Pencil,
  Plus,
  Power,
  RotateCcw,
  UserPlus,
  Users,
} from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "../lib/api";
import { Button } from "../components/ui/Button";
import {
  dataTableBodyCellClassName,
  dataTableClassName,
  dataTableHeadCellClassName,
  rowActionIconButtonClassName,
  rowActionIconButtonDangerClassName,
  rowActionIconButtonSuccessClassName,
  tableActionsClassName,
} from "../components/ui/tableStyles";
import { Input } from "../components/ui/Input";
import { Modal } from "../components/ui/Modal";
import { toFarsiNumber } from "../utils/TofarsiNumber";
import { formatPersianDate } from "../utils/persianDate";
import {
  DebouncedSearchField,
  useDebouncedSearch,
} from "../hooks/useDebouncedSearch";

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
  updatedAt: string;
  userCount: number;
  primaryAdmin: {
    id: string;
    username: string;
    email: string;
    isActive: boolean;
    name: string;
  } | null;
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

type CompanyUserRecord = {
  employeeId: string;
  employmentStatus: string;
  createdAt: string;
  roleCode: CompanyRoleCode;
  person: {
    id: string;
    firstName: string;
    lastName: string;
    phone: string | null;
  };
  user: {
    id: string;
    username: string;
    email: string;
    isActive: boolean;
    lastLoginAt: string | null;
  } | null;
};

type CompanyUsersResponse = {
  success: true;
  data: CompanyUserRecord[];
  pagination: CompaniesResponse["pagination"];
};

type CompanyUserEditValues = CompanyUserFormValues & {
  isActive: boolean;
};

type ModalMode =
  | "create-company"
  | "edit-company"
  | "create-user"
  | "edit-company-user"
  | "company-users"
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

const createEmptyEditUserValues = (): CompanyUserEditValues => ({
  ...createEmptyUserValues(),
  isActive: true,
});

const roleLabel = (code: CompanyRoleCode) =>
  code === "COMPANY_ADMIN" ? "ادمین شرکت" : "کاربر عادی";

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
      <Textarea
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
          <Select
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
          </Select>
        </label>
        <TextField
          id="company-sub-industry"
          label="زیرصنعت"
          value={values.subIndustry}
          onChange={(value) => onChange("subIndustry", value)}
          maxLength={150}
        />
        {!isCreating ? (
          <>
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
          </>
        ) : null}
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
  const [createInitialAdmin, setCreateInitialAdmin] = useState(false);
  const [userValues, setUserValues] = useState(createEmptyUserValues);
  const [editUserValues, setEditUserValues] = useState(createEmptyEditUserValues);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [returnToUsersList, setReturnToUsersList] = useState(false);
  const [companyUsersPage, setCompanyUsersPage] = useState(1);
  const {
    draft: companyUsersSearchDraft,
    setDraft: setCompanyUsersSearchDraft,
    query: companyUsersSearch,
  } = useDebouncedSearch({
    onQueryChange: () => setCompanyUsersPage(1),
  });
  const [page, setPage] = useState(1);
  const {
    draft: searchDraft,
    setDraft: setSearchDraft,
    query: search,
  } = useDebouncedSearch({
    onQueryChange: () => setPage(1),
  });
  const [status, setStatus] = useState<"ACTIVE" | "INACTIVE" | "ALL">("ACTIVE");
  const [sortBy, setSortBy] = useState<
    "name" | "status" | "createdAt" | "updatedAt"
  >("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [isSaving, setIsSaving] = useState(false);
  const [isChangingStatus, setIsChangingStatus] = useState(false);
  const [formError, setFormError] = useState("");

  const companiesQuery = useQuery({
    queryKey: [
      "super-admin",
      "companies",
      page,
      search,
      status,
      sortBy,
      sortOrder,
    ],
    queryFn: async () =>
      (
        await api.get<CompaniesResponse>("/admin/companies", {
          params: { page, limit: pageSize, search, status, sortBy, sortOrder },
        })
      ).data,
  });

  const companyUsersQuery = useQuery({
    queryKey: [
      "super-admin",
      "company-users",
      selectedCompany?.id,
      companyUsersPage,
      companyUsersSearch,
    ],
    enabled:
      Boolean(selectedCompany?.id) &&
      (modalMode === "company-users" || modalMode === "edit-company-user"),
    queryFn: async () =>
      (
        await api.get<CompanyUsersResponse>(
          `/admin/companies/${encodeURIComponent(selectedCompany!.id)}/users`,
          {
            params: {
              page: companyUsersPage,
              limit: 10,
              search: companyUsersSearch,
            },
          },
        )
      ).data,
  });

  const openCreateCompany = () => {
    setSelectedCompany(null);
    setCompanyValues(createEmptyCompanyValues());
    setAdminValues(createEmptyAdminValues());
    setCreateInitialAdmin(false);
    setFormError("");
    setModalMode("create-company");
  };

  const openEditCompany = (company: CompanyRecord) => {
    setSelectedCompany(company);
    setCompanyValues(toCompanyFormValues(company));
    setFormError("");
    setModalMode("edit-company");
  };

  const openCompanyUsers = (company: CompanyRecord) => {
    setSelectedCompany(company);
    setCompanyUsersPage(1);
    setCompanyUsersSearchDraft("");
    setFormError("");
    setModalMode("company-users");
  };

  const openCreateUser = (company: CompanyRecord, afterReturnToList = false) => {
    setSelectedCompany(company);
    setUserValues(createEmptyUserValues());
    setReturnToUsersList(afterReturnToList);
    setFormError("");
    setModalMode("create-user");
  };

  const openEditCompanyUser = (row: CompanyUserRecord) => {
    if (!row.user) return;
    setEditingUserId(row.user.id);
    setEditUserValues({
      firstName: row.person.firstName,
      lastName: row.person.lastName,
      username: row.user.username,
      email: row.user.email,
      password: "",
      phone: row.person.phone ?? "",
      roleCode: row.roleCode,
      isActive: row.user.isActive,
    });
    setFormError("");
    setModalMode("edit-company-user");
  };

  const closeModal = () => {
    if (isSaving || isChangingStatus) return;
    setModalMode(null);
    setSelectedCompany(null);
    setEditingUserId(null);
    setReturnToUsersList(false);
    setFormError("");
  };

  const invalidateCompanyUsers = async () => {
    await queryClient.invalidateQueries({
      queryKey: ["super-admin", "company-users", selectedCompany?.id],
    });
  };

  const updateCompanyField = (
    field: keyof CompanyFormValues,
    value: string,
  ) => {
    setCompanyValues((current) => ({ ...current, [field]: value }));
  };

  const submitForm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (
      !modalMode ||
      modalMode === "deactivate-company" ||
      modalMode === "company-users"
    ) {
      return;
    }
    setIsSaving(true);
    setFormError("");

    try {
      if (modalMode === "create-company") {
        await api.post("/admin/companies", {
          company: toCompanyPayload(companyValues),
          ...(createInitialAdmin
            ? {
                admin: {
                  firstName: adminValues.firstName.trim(),
                  lastName: adminValues.lastName.trim(),
                  username: adminValues.username.trim(),
                  email: adminValues.email.trim(),
                  password: adminValues.password,
                  ...(adminValues.phone.trim()
                    ? { phone: adminValues.phone.trim() }
                    : {}),
                },
              }
            : {}),
        });
        toast.success(
          createInitialAdmin
            ? "شرکت و ادمین اولیه با موفقیت ایجاد شدند."
            : "شرکت با موفقیت ایجاد شد.",
        );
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
        await invalidateCompanyUsers();
        if (returnToUsersList) {
          setModalMode("company-users");
          setReturnToUsersList(false);
          return;
        }
      } else if (
        modalMode === "edit-company-user" &&
        selectedCompany &&
        editingUserId
      ) {
        await api.patch(
          `/admin/companies/${encodeURIComponent(selectedCompany.id)}/users/${encodeURIComponent(editingUserId)}`,
          {
            person: {
              firstName: editUserValues.firstName.trim(),
              lastName: editUserValues.lastName.trim(),
              phone: editUserValues.phone.trim() || null,
            },
            user: {
              username: editUserValues.username.trim(),
              email: editUserValues.email.trim(),
              isActive: editUserValues.isActive,
              ...(editUserValues.password.trim()
                ? { password: editUserValues.password }
                : {}),
            },
            roleCode: editUserValues.roleCode,
          },
        );
        toast.success("اطلاعات کاربر به‌روزرسانی شد.");
        await invalidateCompanyUsers();
        setEditingUserId(null);
        setModalMode("company-users");
        return;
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
          : modalMode === "company-users"
            ? `کاربران شرکت «${selectedCompany?.name ?? ""}»`
            : modalMode === "edit-company-user"
              ? "ویرایش کاربر شرکت"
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
          <DebouncedSearchField
            id="company-search"
            value={searchDraft}
            onChange={setSearchDraft}
            placeholder="نام، شناسه، صنعت یا ادمین اصلی"
            aria-label="جست‌وجوی شرکت"
            maxLength={100}
            wrapperClassName="min-w-0 w-full flex-1 md:max-w-xl"
          />

          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block space-y-1.5 text-sm font-medium text-text-primary">
              وضعیت شرکت
              <Select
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
                className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
              >
                <option value="ACTIVE">فعال</option>
                <option value="INACTIVE">غیرفعال</option>
                <option value="ALL">همه</option>
              </Select>
            </label>
            <label className="block space-y-1.5 text-sm font-medium text-text-primary">
              مرتب‌سازی بر اساس
              <Select
                value={sortBy}
                onChange={(event) => {
                  setSortBy(
                    event.currentTarget.value as
                      | "name"
                      | "status"
                      | "createdAt"
                      | "updatedAt",
                  );
                  setPage(1);
                }}
                className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
              >
                <option value="createdAt">تاریخ ایجاد</option>
                <option value="updatedAt">آخرین به‌روزرسانی</option>
                <option value="name">نام شرکت</option>
                <option value="status">وضعیت</option>
              </Select>
            </label>
            <label className="block space-y-1.5 text-sm font-medium text-text-primary">
              ترتیب
              <Select
                value={sortOrder}
                onChange={(event) => {
                  setSortOrder(event.currentTarget.value === "asc" ? "asc" : "desc");
                  setPage(1);
                }}
                className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
              >
                <option value="desc">نزولی</option>
                <option value="asc">صعودی</option>
              </Select>
            </label>
          </div>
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
            <div className="data-table-viewport mt-5 rounded-xl border border-border">
              <table className={`min-w-[1120px] ${dataTableClassName}`}>
                <thead className="bg-background text-text-secondary">
                  <tr>
                    <th scope="col" className={dataTableHeadCellClassName}>
                      شرکت
                    </th>
                    <th scope="col" className={dataTableHeadCellClassName}>
                      شناسه
                    </th>
                    <th scope="col" className={dataTableHeadCellClassName}>
                      ادمین اصلی
                    </th>
                    <th scope="col" className={dataTableHeadCellClassName}>
                      کاربران
                    </th>
                    <th scope="col" className={dataTableHeadCellClassName}>
                      وضعیت
                    </th>
                    <th scope="col" className={dataTableHeadCellClassName}>
                      تاریخ ایجاد
                    </th>
                    <th scope="col" className={dataTableHeadCellClassName}>
                      آخرین به‌روزرسانی
                    </th>
                    <th scope="col" className={dataTableHeadCellClassName}>
                      عملیات
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {companiesQuery.data.data.map((company) => (
                    <tr key={company.id} className="text-text-primary">
                      <td className={dataTableBodyCellClassName}>
                        <div className="flex items-center justify-center gap-3">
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
                      <td
                        className={`${dataTableBodyCellClassName} text-text-secondary`}
                      >
                        <bdi className="text-xs">{company.id}</bdi>
                      </td>
                      <td className={dataTableBodyCellClassName}>
                        {company.primaryAdmin ? (
                          <span>
                            <span className="block font-medium">
                              {company.primaryAdmin.name ||
                                company.primaryAdmin.username}
                            </span>
                            <span className="block text-xs text-text-secondary">
                              <bdi>{company.primaryAdmin.email}</bdi>
                            </span>
                          </span>
                        ) : (
                          <span className="text-text-secondary">ثبت نشده</span>
                        )}
                      </td>
                      <td className={dataTableBodyCellClassName}>
                        {toFarsiNumber(String(company.userCount))}
                      </td>
                      <td className={dataTableBodyCellClassName}>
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
                      <td
                        className={`${dataTableBodyCellClassName} text-text-secondary`}
                      >
                        {formatPersianDate(company.createdAt) || "—"}
                      </td>
                      <td
                        className={`${dataTableBodyCellClassName} text-text-secondary`}
                      >
                        {formatPersianDate(company.updatedAt) || "—"}
                      </td>
                      <td className={dataTableBodyCellClassName}>
                        <div className={tableActionsClassName}>
                          <Link
                            to={`/admin/companies/${encodeURIComponent(company.id)}`}
                            className={`${rowActionIconButtonClassName} inline-flex items-center justify-center`}
                            aria-label={`جزئیات ${company.name}`}
                            title="مشاهده جزئیات"
                          >
                            <Eye className="size-4" aria-hidden="true" />
                          </Link>
                          <Button
                            type="button"
                            onClick={() => openEditCompany(company)}
                            className={rowActionIconButtonClassName}
                            aria-label={`ویرایش ${company.name}`}
                            title="ویرایش شرکت"
                          >
                            <Pencil className="size-4" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            onClick={() => openCompanyUsers(company)}
                            className={rowActionIconButtonClassName}
                            aria-label={`کاربران ${company.name}`}
                            title="کاربران شرکت"
                          >
                            <Users className="size-4" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            onClick={() => openCreateUser(company)}
                            disabled={!company.isActive || isChangingStatus}
                            className={rowActionIconButtonClassName}
                            aria-label={`ساخت کاربر برای ${company.name}`}
                            title="ساخت کاربر"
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
                              className={rowActionIconButtonDangerClassName}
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
                              className={rowActionIconButtonSuccessClassName}
                              aria-label={`فعال‌سازی ${company.name}`}
                              title="فعال‌سازی شرکت"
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
            ? "اطلاعات شرکت را وارد کنید؛ ایجاد ادمین اولیه اختیاری است."
            : modalMode === "create-user"
              ? `حساب جدید برای شرکت «${selectedCompany?.name ?? ""}» بسازید.`
              : modalMode === "company-users"
                ? "فهرست کاربران دارای دسترسی به این شرکت"
                : modalMode === "edit-company-user"
                  ? "نام، حساب کاربری، نقش و وضعیت ورود را می‌توانید تغییر دهید."
                  : modalMode === "deactivate-company"
                ? `شرکت «${selectedCompany?.name ?? ""}» غیرفعال می‌شود، اما اطلاعات و کاربران آن حذف نخواهند شد.`
                : undefined
        }
        onClose={closeModal}
        closeDisabled={isSaving || isChangingStatus}
        size={modalMode === "company-users" ? "xl" : "lg"}
        footer={
          modalMode === "company-users" ? (
            <>
              <Button
                type="button"
                onClick={closeModal}
                className="h-10 rounded-xl border border-border px-4 text-sm font-medium text-text-secondary hover:bg-background"
              >
                بستن
              </Button>
              <Button
                type="button"
                onClick={() =>
                  selectedCompany &&
                  openCreateUser(selectedCompany, true)
                }
                disabled={!selectedCompany?.isActive}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-50"
              >
                <UserPlus className="size-4" aria-hidden />
                افزودن کاربر
              </Button>
            </>
          ) : modalMode === "deactivate-company" ? (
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
        {modalMode === "company-users" ? (
          <div className="space-y-4">
            <DebouncedSearchField
              label="جست‌وجوی کاربر"
              value={companyUsersSearchDraft}
              onChange={setCompanyUsersSearchDraft}
              placeholder="نام، نام کاربری یا ایمیل"
              maxLength={100}
            />
            {companyUsersQuery.isLoading ? (
              <div className="flex items-center justify-center gap-2 py-10 text-sm text-text-secondary">
                <LoaderCircle className="size-5 animate-spin" />
                در حال دریافت کاربران...
              </div>
            ) : companyUsersQuery.isError ? (
              <p className="text-sm text-danger" role="alert">
                {getApiErrorMessage(
                  companyUsersQuery.error,
                  "دریافت کاربران شرکت انجام نشد.",
                )}
              </p>
            ) : (companyUsersQuery.data?.data.length ?? 0) === 0 ? (
              <p className="rounded-xl border border-dashed border-border py-8 text-center text-sm text-text-secondary">
                کاربری برای این شرکت ثبت نشده است.
              </p>
            ) : (
              <div className="data-table-viewport rounded-xl border border-border">
                <table className={`min-w-[640px] ${dataTableClassName}`}>
                  <thead className="bg-background text-text-secondary">
                    <tr>
                      <th scope="col" className={dataTableHeadCellClassName}>
                        نام
                      </th>
                      <th scope="col" className={dataTableHeadCellClassName}>
                        حساب کاربری
                      </th>
                      <th scope="col" className={dataTableHeadCellClassName}>
                        نقش
                      </th>
                      <th scope="col" className={dataTableHeadCellClassName}>
                        وضعیت
                      </th>
                      <th scope="col" className={dataTableHeadCellClassName}>
                        عملیات
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {companyUsersQuery.data?.data.map((row) => (
                      <tr key={row.employeeId}>
                        <td className={dataTableBodyCellClassName}>
                          {row.person.firstName} {row.person.lastName}
                        </td>
                        <td
                          className={`${dataTableBodyCellClassName} text-text-secondary`}
                        >
                          <div>
                            <bdi>{row.user?.username}</bdi>
                          </div>
                          <div className="text-xs">
                            <bdi>{row.user?.email}</bdi>
                          </div>
                        </td>
                        <td className={dataTableBodyCellClassName}>
                          {roleLabel(row.roleCode)}
                        </td>
                        <td className={dataTableBodyCellClassName}>
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs ${
                              row.user?.isActive
                                ? "bg-success/10 text-success"
                                : "bg-text-secondary/10 text-text-secondary"
                            }`}
                          >
                            {row.user?.isActive ? "فعال" : "غیرفعال"}
                          </span>
                        </td>
                        <td className={dataTableBodyCellClassName}>
                          <div className={tableActionsClassName}>
                            <Button
                              type="button"
                              onClick={() => openEditCompanyUser(row)}
                              disabled={!row.user}
                              className={rowActionIconButtonClassName}
                              aria-label="ویرایش کاربر"
                              title="ویرایش کاربر"
                            >
                              <Pencil className="size-4" aria-hidden="true" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : modalMode === "deactivate-company" ? (
          <div className="space-y-3">
            <p className="text-sm leading-6 text-text-secondary">
            کاربران این شرکت به منابع همین شرکت دسترسی نخواهند داشت و
            اطلاعات یا کارکنان حذف نمی‌شوند. دسترسی هر کاربر به شرکت‌های فعال
            دیگرش باقی می‌ماند؛ شرکت را می‌توانید بعداً دوباره فعال کنید.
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
            {modalMode === "edit-company-user" ? (
              <div className="space-y-4">
                <label className="block space-y-1.5">
                  <span className="text-sm font-medium text-text-primary">
                    نقش کاربر
                  </span>
                  <Select
                    value={editUserValues.roleCode}
                    onChange={(event) =>
                      setEditUserValues((current) => ({
                        ...current,
                        roleCode:
                          event.currentTarget.value === "COMPANY_ADMIN"
                            ? "COMPANY_ADMIN"
                            : "EMPLOYEE",
                      }))
                    }
                    className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm"
                  >
                    <option value="EMPLOYEE">کاربر عادی</option>
                    <option value="COMPANY_ADMIN">ادمین شرکت</option>
                  </Select>
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <Input
                    type="checkbox"
                    checked={editUserValues.isActive}
                    onChange={(e) =>
                      setEditUserValues((c) => ({
                        ...c,
                        isActive: e.target.checked,
                      }))
                    }
                  />
                  امکان ورود به سیستم (حساب فعال)
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField
                    id="edit-user-first-name"
                    label="نام"
                    value={editUserValues.firstName}
                    onChange={(value) =>
                      setEditUserValues((c) => ({ ...c, firstName: value }))
                    }
                    required
                    maxLength={100}
                  />
                  <TextField
                    id="edit-user-last-name"
                    label="نام خانوادگی"
                    value={editUserValues.lastName}
                    onChange={(value) =>
                      setEditUserValues((c) => ({ ...c, lastName: value }))
                    }
                    required
                    maxLength={100}
                  />
                  <TextField
                    id="edit-user-username"
                    label="نام کاربری"
                    value={editUserValues.username}
                    onChange={(value) =>
                      setEditUserValues((c) => ({ ...c, username: value }))
                    }
                    required
                    minLength={3}
                    maxLength={100}
                    pattern="[A-Za-z0-9._-]+"
                  />
                  <TextField
                    id="edit-user-email"
                    label="ایمیل"
                    type="email"
                    value={editUserValues.email}
                    onChange={(value) =>
                      setEditUserValues((c) => ({ ...c, email: value }))
                    }
                    required
                    maxLength={255}
                  />
                  <TextField
                    id="edit-user-password"
                    label="گذرواژه جدید (اختیاری)"
                    type="password"
                    value={editUserValues.password}
                    onChange={(value) =>
                      setEditUserValues((c) => ({ ...c, password: value }))
                    }
                    minLength={5}
                    maxLength={20}
                    autoComplete="new-password"
                  />
                  <TextField
                    id="edit-user-phone"
                    label="شماره همراه (اختیاری)"
                    value={editUserValues.phone}
                    onChange={(value) =>
                      setEditUserValues((c) => ({ ...c, phone: value }))
                    }
                    pattern="09[0-9]{9}"
                    maxLength={11}
                  />
                </div>
              </div>
            ) : modalMode === "create-user" ? (
              <div className="space-y-4">
                <label className="block space-y-1.5">
                  <span className="text-sm font-medium text-text-primary">
                    نقش کاربر
                  </span>
                  <Select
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
                  </Select>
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
                    <label className="flex items-start gap-2 text-sm font-medium text-text-primary">
                      <Input
                        type="checkbox"
                        checked={createInitialAdmin}
                        onChange={(event) =>
                          setCreateInitialAdmin(event.currentTarget.checked)
                        }
                        className="mt-1"
                      />
                      ایجاد ادمین اولیه برای شرکت
                    </label>
                    <p className="mt-2 text-xs leading-5 text-text-secondary">
                      در صورت انتخاب، ساخت شرکت و حساب ادمین در یک تراکنش انجام می‌شود.
                    </p>
                    {createInitialAdmin && (
                      <>
                        <h3 className="mb-3 mt-4 text-sm font-bold text-text-primary">
                          اطلاعات ادمین اولیه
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
                      </>
                    )}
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
