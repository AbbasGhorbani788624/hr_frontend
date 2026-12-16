import { Input } from "../components/ui/Input";
import { Select } from "../components/ui/Select";
import { useMemo, useState, type FormEvent } from "react";
import {
  Eye,
  LoaderCircle,
  Pencil,
  Plus,
  Shield,
  UserRound,
} from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "../lib/api";
import { Button } from "../components/ui/Button";
import { Modal } from "../components/ui/Modal";
import {
  dataTableBodyCellClassName,
  dataTableClassName,
  dataTableHeadCellClassName,
  rowActionIconButtonClassName,
  tableActionsClassName,
} from "../components/ui/tableStyles";
import { useDebouncedSearch } from "../hooks/useDebouncedSearch";
import { formatPersianDate } from "../utils/persianDate";
import { toFarsiNumber } from "../utils/TofarsiNumber";

type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};

type UserCompany = {
  id: string;
  name: string;
  isActive: boolean;
  roles: string[];
};

type UserRecord = {
  id: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  isActive: boolean;
  systemRole: "SUPER_ADMIN" | "USER";
  roles: string[];
  companies: UserCompany[];
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
};

type UsersResponse = {
  success: true;
  data: UserRecord[];
  pagination: Pagination;
};

type CompaniesResponse = {
  success: true;
  data: Array<{ id: string; name: string; isActive: boolean }>;
  pagination: Pagination;
};

type UserDetailsResponse = {
  success: true;
  data: UserRecord;
};

type AuditLog = {
  id: string;
  action: string;
  createdAt: string;
  user: { id: string; username: string } | null;
  company: { id: string; name: string } | null;
};

type AuditLogsResponse = {
  success: true;
  data: AuditLog[];
};

type UserForm = {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  password: string;
  phone: string;
  companyId: string;
  roleCode: "EMPLOYEE" | "COMPANY_ADMIN";
};

const emptyForm = (): UserForm => ({
  firstName: "",
  lastName: "",
  username: "",
  email: "",
  password: "",
  phone: "",
  companyId: "",
  roleCode: "EMPLOYEE",
});

const roleLabels: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  COMPANY_ADMIN: "ادمین شرکت",
  EMPLOYEE: "کاربر عادی",
};

const actionLabels: Record<string, string> = {
  SUPER_ADMIN_USER_CREATED: "ایجاد کاربر",
  SUPER_ADMIN_USER_UPDATED: "ویرایش کاربر",
  SUPER_ADMIN_USER_ACTIVATED: "فعال‌سازی حساب",
  SUPER_ADMIN_USER_DEACTIVATED: "غیرفعال‌سازی حساب",
  SUPER_ADMIN_ROLE_GRANTED: "اعطای نقش Super Admin",
  SUPER_ADMIN_ROLE_REVOKED: "لغو نقش Super Admin",
  SUPER_ADMIN_USER_CREATE_FAILED: "شکست در ایجاد کاربر",
  SUPER_ADMIN_USER_UPDATE_FAILED: "شکست در ویرایش کاربر",
  SUPER_ADMIN_ROLE_CHANGE_FAILED: "شکست در تغییر نقش Super Admin",
  COMPANY_ADMIN_CREATED: "ایجاد ادمین شرکت",
  COMPANY_USER_CREATED: "ایجاد کاربر شرکت",
  COMPANY_USER_UPDATED: "ویرایش کاربر شرکت",
  COMPANY_USER_UPDATE_FAILED: "شکست در ویرایش کاربر شرکت",
  EMPLOYEE_ACCOUNT_DEACTIVATION_FAILED: "شکست در غیرفعال‌سازی حساب",
};

const pageSize = 10;

function PageControls({
  pagination,
  onPageChange,
}: {
  pagination?: Pagination;
  onPageChange: (page: number) => void;
}) {
  if (!pagination || pagination.totalPages <= 1) return null;

  return (
    <div className="mt-3 flex items-center justify-between gap-3 text-sm text-text-secondary">
      <span>
        صفحه {toFarsiNumber(pagination.page)} از{" "}
        {toFarsiNumber(pagination.totalPages)}
      </span>
      <div className="flex gap-2">
        <Button
          type="button"
          onClick={() => onPageChange(pagination.page - 1)}
          disabled={!pagination.hasPreviousPage}
          className="rounded-lg border border-border px-3 py-1.5 disabled:opacity-40"
        >
          قبلی
        </Button>
        <Button
          type="button"
          onClick={() => onPageChange(pagination.page + 1)}
          disabled={!pagination.hasNextPage}
          className="rounded-lg border border-border px-3 py-1.5 disabled:opacity-40"
        >
          بعدی
        </Button>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  required = false,
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
  autoComplete?: string;
}) {
  return (
    <label className="block space-y-1.5 text-sm font-medium text-text-primary">
      <span>{label}</span>
      <Input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required={required}
        autoComplete={autoComplete}
        className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
      />
    </label>
  );
}

export function SuperAdminUsersPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");
  const [role, setRole] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [selectedCompanyOption, setSelectedCompanyOption] = useState<
    CompaniesResponse["data"][number] | null
  >(null);
  const [companyOptionsPage, setCompanyOptionsPage] = useState(1);
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [form, setForm] = useState<UserForm>(emptyForm);
  const [editForm, setEditForm] = useState({
    firstName: "",
    lastName: "",
    username: "",
    email: "",
  });
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isChangingRole, setIsChangingRole] = useState(false);
  const {
    draft: searchDraft,
    setDraft: setSearchDraft,
    query: search,
  } = useDebouncedSearch({ onQueryChange: () => setPage(1) });

  const usersQuery = useQuery({
    queryKey: [
      "super-admin",
      "users",
      page,
      search,
      status,
      role,
      companyId,
      sortBy,
      sortOrder,
    ],
    queryFn: async () =>
      (
        await api.get<UsersResponse>("/admin/users", {
          params: {
            page,
            limit: pageSize,
            search,
            status,
            ...(role ? { role } : {}),
            ...(companyId ? { companyId } : {}),
            sortBy,
            sortOrder,
          },
        })
      ).data,
  });

  const companiesQuery = useQuery({
    queryKey: ["super-admin", "user-company-options", companyOptionsPage],
    queryFn: async () =>
      (
        await api.get<CompaniesResponse>("/admin/users/companies", {
          params: { page: companyOptionsPage, limit: 100, status: "ALL" },
        })
      ).data,
  });

  const userQuery = useQuery({
    queryKey: ["super-admin", "user", selectedUserId],
    enabled: Boolean(selectedUserId),
    queryFn: async () =>
      (
        await api.get<UserDetailsResponse>(
          `/admin/users/${encodeURIComponent(selectedUserId!)}`,
        )
      ).data.data,
  });

  const auditQuery = useQuery({
    queryKey: ["super-admin", "user-audit-logs", selectedUserId],
    enabled: Boolean(selectedUserId),
    queryFn: async () =>
      (
        await api.get<AuditLogsResponse>(
          `/admin/users/${encodeURIComponent(selectedUserId!)}/audit-logs`,
          { params: { page: 1, limit: 20 } },
        )
      ).data.data,
  });

  const users = usersQuery.data?.data ?? [];
  const selectedUser = userQuery.data;
  const auditLogs = auditQuery.data ?? [];
  const pagination = usersQuery.data?.pagination;
  const companyOptions = companiesQuery.data?.data ?? [];
  const companyOptionsPagination = companiesQuery.data?.pagination;
  const companyOptionsTotalPages = Math.max(
    companyOptionsPagination?.totalPages ?? 1,
    1,
  );
  const totalPages = Math.max(pagination?.totalPages ?? 1, 1);
  const sortedRoleLabels = useMemo(
    () => (selectedUser?.roles ?? []).map((code) => roleLabels[code] ?? code),
    [selectedUser?.roles],
  );

  const resetListQueries = async () => {
    await queryClient.invalidateQueries({ queryKey: ["super-admin", "users"] });
    await queryClient.invalidateQueries({
      queryKey: ["super-admin", "user", selectedUserId],
    });
    await queryClient.invalidateQueries({
      queryKey: ["super-admin", "user-audit-logs", selectedUserId],
    });
  };

  const createUser = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setFormError("");
    try {
      await api.post("/admin/users", {
        person: {
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          ...(form.phone.trim() ? { phone: form.phone.trim() } : {}),
        },
        user: {
          username: form.username.trim(),
          email: form.email.trim(),
          password: form.password,
        },
        ...(form.companyId
          ? { companyId: form.companyId, roleCode: form.roleCode }
          : {}),
      });
      toast.success("کاربر با موفقیت ایجاد شد.");
      setIsCreateOpen(false);
      setForm(emptyForm());
      setPage(1);
      await queryClient.invalidateQueries({
        queryKey: ["super-admin", "users"],
      });
    } catch (error) {
      setFormError(getApiErrorMessage(error, "ایجاد کاربر انجام نشد."));
    } finally {
      setIsSaving(false);
    }
  };

  const openEdit = () => {
    if (!selectedUser) return;
    setEditForm({
      firstName: selectedUser.firstName,
      lastName: selectedUser.lastName,
      username: selectedUser.username,
      email: selectedUser.email,
    });
    setFormError("");
    setIsEditOpen(true);
  };

  const saveEdit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedUserId) return;
    setIsSaving(true);
    setFormError("");
    try {
      await api.patch(`/admin/users/${encodeURIComponent(selectedUserId)}`, {
        person: {
          firstName: editForm.firstName.trim(),
          lastName: editForm.lastName.trim(),
        },
        user: {
          username: editForm.username.trim(),
          email: editForm.email.trim(),
        },
      });
      toast.success("اطلاعات کاربر به‌روزرسانی شد.");
      setIsEditOpen(false);
      await resetListQueries();
    } catch (error) {
      setFormError(getApiErrorMessage(error, "ویرایش کاربر انجام نشد."));
    } finally {
      setIsSaving(false);
    }
  };

  const changeAccountStatus = async (user: UserRecord) => {
    if (!selectedUserId) return;
    const action = user.isActive ? "غیرفعال‌سازی" : "فعال‌سازی";
    const impact = user.isActive
      ? "ورود این کاربر به کل سامانه متوقف و نشست‌های فعال او باطل می‌شود. ارتباط‌های شرکتی حذف نخواهند شد."
      : "ورود این کاربر به سامانه دوباره فعال می‌شود.";
    if (!window.confirm(`${action} حساب؟ ${impact}`)) return;
    setIsSaving(true);
    try {
      await api.patch(`/admin/users/${encodeURIComponent(user.id)}`, {
        user: { isActive: !user.isActive },
      });
      toast.success(`حساب کاربر ${user.isActive ? "غیرفعال" : "فعال"} شد.`);
      await resetListQueries();
    } catch (error) {
      toast.error(getApiErrorMessage(error, `${action} حساب انجام نشد.`));
    } finally {
      setIsSaving(false);
    }
  };

  const changeSuperAdminRole = async (user: UserRecord) => {
    const isSuperAdmin = user.systemRole === "SUPER_ADMIN";
    const action = isSuperAdmin
      ? "لغو نقش Super Admin"
      : "اعطای نقش Super Admin";
    const notice = isSuperAdmin
      ? "این تغییر تنها در صورت باقی‌ماندن حداقل یک Super Admin فعال ممکن است."
      : "این نقش دسترسی مدیریتی سراسری ایجاد می‌کند.";
    if (!window.confirm(`${action} برای ${user.username}؟ ${notice}`)) return;
    setIsChangingRole(true);
    try {
      await api.patch(
        `/admin/users/${encodeURIComponent(user.id)}/super-admin-role`,
        { isSuperAdmin: !isSuperAdmin },
      );
      toast.success("نقش Super Admin به‌روزرسانی شد.");
      await resetListQueries();
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "تغییر نقش Super Admin انجام نشد."),
      );
    } finally {
      setIsChangingRole(false);
    }
  };

  const updateForm = (key: keyof UserForm, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  return (
    <section className="mx-auto max-w-7xl space-y-5 pb-8" dir="rtl">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <div>
          <p className="text-sm font-semibold text-primary">مدیریت سامانه</p>
          <h1 className="mt-1 text-xl font-bold text-text-primary">
            مدیریت کاربران
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            مدیریت حساب‌های سراسری و مشاهده ارتباط‌های شرکتی؛ بدون مدیریت
            نقش‌های داخلی HR.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => {
            setForm(emptyForm());
            setFormError("");
            setIsCreateOpen(true);
          }}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90"
        >
          <Plus className="size-4" aria-hidden="true" />
          ایجاد کاربر
        </Button>
      </header>

      <div className="grid gap-3 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-5">
        <Input
          value={searchDraft}
          onChange={(event) => setSearchDraft(event.target.value)}
          placeholder="جست‌وجوی نام، ایمیل یا نام کاربری"
          aria-label="جست‌وجوی کاربران"
          className="h-10 rounded-xl border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
        />
        <div className="space-y-1">
          <Select
            value={companyId}
            onChange={(event) => {
              setCompanyId(event.target.value);
              setSelectedCompanyOption(
                companyOptions.find(
                  (company) => company.id === event.target.value,
                ) ?? null,
              );
              setPage(1);
            }}
            aria-label="فیلتر شرکت"
            className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm"
          >
            <option value="">همه شرکت‌ها</option>
            {companyId &&
              selectedCompanyOption &&
              !companyOptions.some((company) => company.id === companyId) && (
                <option value={companyId}>
                  {selectedCompanyOption.name}
                  {selectedCompanyOption.isActive ? "" : " (غیرفعال)"}
                </option>
              )}
            {companyOptions.map((company) => (
              <option key={company.id} value={company.id}>
                {company.name}
                {company.isActive ? "" : " (غیرفعال)"}
              </option>
            ))}
          </Select>
          {companyOptionsTotalPages > 1 && (
            <div className="flex items-center justify-between text-xs text-text-secondary">
              <Button
                type="button"
                onClick={() =>
                  setCompanyOptionsPage((current) => Math.max(current - 1, 1))
                }
                disabled={!companyOptionsPagination?.hasPreviousPage}
                className="disabled:opacity-40"
              >
                قبلی
              </Button>
              <span>
                {toFarsiNumber(companyOptionsPagination?.page ?? 1)} /{" "}
                {toFarsiNumber(companyOptionsTotalPages)}
              </span>
              <Button
                type="button"
                onClick={() =>
                  setCompanyOptionsPage((current) =>
                    Math.min(current + 1, companyOptionsTotalPages),
                  )
                }
                disabled={!companyOptionsPagination?.hasNextPage}
                className="disabled:opacity-40"
              >
                بعدی
              </Button>
            </div>
          )}
        </div>
        <Select
          value={role}
          onChange={(event) => {
            setRole(event.target.value);
            setPage(1);
          }}
          aria-label="فیلتر نقش"
          className="h-10 rounded-xl border border-border bg-surface px-3 text-sm"
        >
          <option value="">همه نقش‌ها</option>
          <option value="SUPER_ADMIN">Super Admin</option>
          <option value="COMPANY_ADMIN">ادمین شرکت</option>
          <option value="EMPLOYEE">کاربر عادی</option>
          <option value="UNASSIGNED">بدون نقش سازمانی</option>
        </Select>
        <Select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as typeof status);
            setPage(1);
          }}
          aria-label="فیلتر وضعیت حساب"
          className="h-10 rounded-xl border border-border bg-surface px-3 text-sm"
        >
          <option value="ALL">همه وضعیت‌ها</option>
          <option value="ACTIVE">فعال</option>
          <option value="INACTIVE">غیرفعال</option>
        </Select>
        <div className="flex gap-2">
          <Select
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
            aria-label="مرتب‌سازی کاربران"
            className="h-10 min-w-0 flex-1 rounded-xl border border-border bg-surface px-2 text-sm"
          >
            <option value="createdAt">تاریخ ایجاد</option>
            <option value="lastLoginAt">آخرین ورود</option>
            <option value="username">نام کاربری</option>
            <option value="email">ایمیل</option>
            <option value="status">وضعیت</option>
          </Select>
          <Button
            type="button"
            onClick={() =>
              setSortOrder((current) => (current === "asc" ? "desc" : "asc"))
            }
            aria-label="تغییر جهت مرتب‌سازی"
            className="h-10 rounded-xl border border-border px-3 text-sm hover:bg-background"
          >
            {sortOrder === "asc" ? "صعودی" : "نزولی"}
          </Button>
        </div>
      </div>
      {companiesQuery.isError && (
        <p
          className="rounded-xl border border-danger/30 bg-danger/5 p-3 text-sm text-danger"
          role="alert"
        >
          {getApiErrorMessage(
            companiesQuery.error,
            "دریافت فهرست شرکت‌ها انجام نشد.",
          )}
        </p>
      )}

      <div className="overflow-x-auto rounded-2xl border border-border bg-surface p-4 shadow-sm">
        {usersQuery.isLoading ? (
          <div className="flex min-h-48 items-center justify-center gap-2 text-sm text-text-secondary">
            <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
            در حال دریافت کاربران...
          </div>
        ) : usersQuery.isError ? (
          <p
            className="rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger"
            role="alert"
          >
            {getApiErrorMessage(
              usersQuery.error,
              "دریافت فهرست کاربران انجام نشد.",
            )}
          </p>
        ) : (
          <>
            <div className="mb-3 text-sm text-text-secondary">
              تعداد کاربران: {toFarsiNumber(pagination?.total ?? 0)}
            </div>
            <table className={dataTableClassName}>
              <thead>
                <tr>
                  <th className={dataTableHeadCellClassName}>کاربر</th>
                  <th className={dataTableHeadCellClassName}>وضعیت و نقش</th>
                  <th className={dataTableHeadCellClassName}>شرکت‌ها</th>
                  <th className={dataTableHeadCellClassName}>آخرین ورود</th>
                  <th className={dataTableHeadCellClassName}>تاریخ ایجاد</th>
                  <th className={dataTableHeadCellClassName}>عملیات</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td className={dataTableBodyCellClassName}>
                      <div className="font-semibold text-text-primary">
                        {[user.firstName, user.lastName]
                          .filter(Boolean)
                          .join(" ") || "—"}
                      </div>
                      <div className="text-xs text-text-secondary">
                        {user.username} · {user.email}
                      </div>
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      <span
                        className={
                          user.isActive ? "text-success" : "text-danger"
                        }
                      >
                        {user.isActive ? "فعال" : "غیرفعال"}
                      </span>
                      <div className="mt-1 text-xs text-text-secondary">
                        {user.systemRole === "SUPER_ADMIN"
                          ? roleLabels.SUPER_ADMIN
                          : user.roles
                              .map((code) => roleLabels[code] ?? code)
                              .join("، ") || "بدون نقش"}
                      </div>
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      {user.companies.length
                        ? user.companies
                            .map((company) => company.name)
                            .join("، ")
                        : "بدون شرکت"}
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      {user.lastLoginAt
                        ? formatPersianDate(user.lastLoginAt)
                        : "ثبت نشده"}
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      {formatPersianDate(user.createdAt)}
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      <div className={tableActionsClassName}>
                        <Button
                          type="button"
                          onClick={() => setSelectedUserId(user.id)}
                          aria-label={`جزئیات ${user.username}`}
                          title="مشاهده جزئیات"
                          className={rowActionIconButtonClassName}
                        >
                          <Eye className="size-4" aria-hidden="true" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className={`${dataTableBodyCellClassName} py-12 text-center text-text-secondary`}
                    >
                      کاربری با این مشخصات پیدا نشد.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            <PageControls
              pagination={pagination}
              onPageChange={(nextPage) =>
                setPage(Math.min(Math.max(nextPage, 1), totalPages))
              }
            />
          </>
        )}
      </div>

      <Modal
        isOpen={isCreateOpen}
        title="ایجاد کاربر"
        description="در صورت انتخاب شرکت، فقط نقش‌های مجاز در سطح شرکت قابل تخصیص هستند."
        onClose={() => !isSaving && setIsCreateOpen(false)}
        closeDisabled={isSaving}
        size="lg"
        footer={
          <>
            <Button
              type="button"
              onClick={() => setIsCreateOpen(false)}
              disabled={isSaving}
              className="h-10 rounded-xl border border-border px-4 text-sm"
            >
              انصراف
            </Button>
            <Button
              type="submit"
              form="super-admin-create-user"
              disabled={isSaving}
              className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white disabled:opacity-50"
            >
              {isSaving ? "در حال ذخیره..." : "ایجاد کاربر"}
            </Button>
          </>
        }
      >
        <form
          id="super-admin-create-user"
          onSubmit={(event) => void createUser(event)}
          className="grid gap-4 sm:grid-cols-2"
        >
          <Field
            label="نام"
            value={form.firstName}
            onChange={(value) => updateForm("firstName", value)}
            required
          />
          <Field
            label="نام خانوادگی"
            value={form.lastName}
            onChange={(value) => updateForm("lastName", value)}
            required
          />
          <Field
            label="نام کاربری"
            value={form.username}
            onChange={(value) => updateForm("username", value)}
            required
            autoComplete="username"
          />
          <Field
            label="ایمیل"
            type="email"
            value={form.email}
            onChange={(value) => updateForm("email", value)}
            required
            autoComplete="email"
          />
          <Field
            label="رمز عبور"
            type="password"
            value={form.password}
            onChange={(value) => updateForm("password", value)}
            required
            autoComplete="new-password"
          />
          <Field
            label="تلفن (اختیاری)"
            value={form.phone}
            onChange={(value) => updateForm("phone", value)}
          />
          <label className="block space-y-1.5 text-sm font-medium text-text-primary sm:col-span-2">
            <span>شرکت (اختیاری)</span>
            <Select
              value={form.companyId}
              onChange={(event) => updateForm("companyId", event.target.value)}
              className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm"
            >
              <option value="">بدون دسترسی شرکتی</option>
              {companyOptions
                .filter((company) => company.isActive)
                .map((company) => (
                  <option key={company.id} value={company.id}>
                    {company.name}
                  </option>
                ))}
            </Select>
            {companyOptionsTotalPages > 1 && (
              <div className="mt-2 flex items-center justify-between text-xs text-text-secondary">
                <Button
                  type="button"
                  onClick={() =>
                    setCompanyOptionsPage((current) => Math.max(current - 1, 1))
                  }
                  disabled={!companyOptionsPagination?.hasPreviousPage}
                  className="disabled:opacity-40"
                >
                  قبلی
                </Button>
                <span>
                  صفحه {toFarsiNumber(companyOptionsPagination?.page ?? 1)} از{" "}
                  {toFarsiNumber(companyOptionsTotalPages)}
                </span>
                <Button
                  type="button"
                  onClick={() =>
                    setCompanyOptionsPage((current) =>
                      Math.min(current + 1, companyOptionsTotalPages),
                    )
                  }
                  disabled={!companyOptionsPagination?.hasNextPage}
                  className="disabled:opacity-40"
                >
                  بعدی
                </Button>
              </div>
            )}
          </label>
          {form.companyId && (
            <label className="block space-y-1.5 text-sm font-medium text-text-primary sm:col-span-2">
              <span>نقش در شرکت</span>
              <Select
                value={form.roleCode}
                onChange={(event) => updateForm("roleCode", event.target.value)}
                className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm"
              >
                <option value="EMPLOYEE">کاربر عادی</option>
                <option value="COMPANY_ADMIN">ادمین شرکت</option>
              </Select>
            </label>
          )}
          {formError && (
            <p className="text-sm text-danger sm:col-span-2" role="alert">
              {formError}
            </p>
          )}
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(selectedUserId)}
        title={
          selectedUser ? `اطلاعات ${selectedUser.username}` : "جزئیات کاربر"
        }
        onClose={() =>
          !isSaving && !isChangingRole && !isEditOpen && setSelectedUserId(null)
        }
        closeDisabled={isSaving || isChangingRole || isEditOpen}
        size="lg"
        footer={
          selectedUser ? (
            <>
              <Button
                type="button"
                onClick={() => void changeAccountStatus(selectedUser)}
                disabled={isSaving}
                className={`h-10 rounded-xl border px-3 text-sm ${selectedUser.isActive ? "border-danger/30 text-danger" : "border-success/30 text-success"}`}
              >
                {selectedUser.isActive ? "غیرفعال‌سازی حساب" : "فعال‌سازی حساب"}
              </Button>
              <Button
                type="button"
                onClick={() => void changeSuperAdminRole(selectedUser)}
                disabled={
                  isChangingRole ||
                  (!selectedUser.isActive &&
                    selectedUser.systemRole !== "SUPER_ADMIN")
                }
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-border px-3 text-sm disabled:opacity-50"
              >
                <Shield className="size-4" aria-hidden="true" />
                {isChangingRole
                  ? "در حال تغییر..."
                  : selectedUser.systemRole === "SUPER_ADMIN"
                    ? "لغو Super Admin"
                    : "اعطای Super Admin"}
              </Button>
              <Button
                type="button"
                onClick={openEdit}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-3 text-sm font-semibold text-white"
              >
                <Pencil className="size-4" aria-hidden="true" />
                ویرایش
              </Button>
            </>
          ) : undefined
        }
      >
        {userQuery.isLoading ? (
          <div className="flex min-h-40 items-center justify-center gap-2 text-sm text-text-secondary">
            <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
            در حال دریافت جزئیات...
          </div>
        ) : userQuery.isError || !selectedUser ? (
          <p className="text-sm text-danger" role="alert">
            {getApiErrorMessage(
              userQuery.error,
              "دریافت جزئیات کاربر انجام نشد.",
            )}
          </p>
        ) : (
          <div className="space-y-5">
            <div className="grid gap-3 rounded-xl bg-background p-4 text-sm sm:grid-cols-2">
              <p>
                <span className="text-text-secondary">نام: </span>
                {selectedUser.firstName} {selectedUser.lastName}
              </p>
              <p>
                <span className="text-text-secondary">حساب: </span>
                {selectedUser.username} · {selectedUser.email}
              </p>
              <p>
                <span className="text-text-secondary">وضعیت: </span>
                {selectedUser.isActive ? "فعال" : "غیرفعال"}
              </p>
              <p>
                <span className="text-text-secondary">نقش‌ها: </span>
                {sortedRoleLabels.join("، ") || "بدون نقش"}
              </p>
              <p>
                <span className="text-text-secondary">آخرین ورود: </span>
                {selectedUser.lastLoginAt
                  ? formatPersianDate(selectedUser.lastLoginAt)
                  : "ثبت نشده"}
              </p>
              <p>
                <span className="text-text-secondary">تاریخ ایجاد: </span>
                {formatPersianDate(selectedUser.createdAt)}
              </p>
            </div>
            <section>
              <h2 className="mb-2 flex items-center gap-2 text-sm font-bold text-text-primary">
                <UserRound className="size-4" aria-hidden="true" />
                شرکت‌های مرتبط
              </h2>
              {selectedUser.companies.length ? (
                <ul className="space-y-2">
                  {selectedUser.companies.map((company) => (
                    <li
                      key={company.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-3 text-sm"
                    >
                      <span>{company.name}</span>
                      <span
                        className={
                          company.isActive ? "text-success" : "text-danger"
                        }
                      >
                        {company.isActive ? "فعال" : "غیرفعال"}
                      </span>
                      <span className="text-xs text-text-secondary">
                        {company.roles
                          .map((code) => roleLabels[code] ?? code)
                          .join("، ") || "بدون نقش"}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-xl border border-border p-3 text-sm text-text-secondary">
                  کاربر به شرکتی مرتبط نیست.
                </p>
              )}
            </section>
            <section>
              <h2 className="mb-2 font-bold text-text-primary">
                تاریخچه عملیات مدیریتی
              </h2>
              {auditQuery.isLoading ? (
                <p className="text-sm text-text-secondary">
                  در حال دریافت تاریخچه...
                </p>
              ) : auditQuery.isError ? (
                <p className="text-sm text-danger" role="alert">
                  {getApiErrorMessage(
                    auditQuery.error,
                    "دریافت تاریخچه انجام نشد.",
                  )}
                </p>
              ) : auditLogs.length ? (
                <ul className="space-y-2">
                  {auditLogs.map((log) => (
                    <li
                      key={log.id}
                      className="flex flex-wrap justify-between gap-2 rounded-xl border border-border p-3 text-sm"
                    >
                      <span>{actionLabels[log.action] ?? log.action}</span>
                      <span className="text-text-secondary">
                        {log.user?.username ?? "عامل نامشخص"}
                        {log.company ? ` · ${log.company.name}` : ""}
                        {" · "}
                        {formatPersianDate(log.createdAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-xl border border-border p-3 text-sm text-text-secondary">
                  عملیات مدیریتی ثبت‌شده‌ای وجود ندارد.
                </p>
              )}
            </section>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={isEditOpen}
        title="ویرایش اطلاعات کاربر"
        onClose={() => !isSaving && setIsEditOpen(false)}
        closeDisabled={isSaving}
        footer={
          <>
            <Button
              type="button"
              onClick={() => setIsEditOpen(false)}
              disabled={isSaving}
              className="h-10 rounded-xl border border-border px-4 text-sm"
            >
              انصراف
            </Button>
            <Button
              type="submit"
              form="super-admin-edit-user"
              disabled={isSaving}
              className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white"
            >
              {isSaving ? "در حال ذخیره..." : "ذخیره تغییرات"}
            </Button>
          </>
        }
      >
        <form
          id="super-admin-edit-user"
          onSubmit={(event) => void saveEdit(event)}
          className="grid gap-4 sm:grid-cols-2"
        >
          <Field
            label="نام"
            value={editForm.firstName}
            onChange={(value) =>
              setEditForm((current) => ({ ...current, firstName: value }))
            }
            required
          />
          <Field
            label="نام خانوادگی"
            value={editForm.lastName}
            onChange={(value) =>
              setEditForm((current) => ({ ...current, lastName: value }))
            }
            required
          />
          <Field
            label="نام کاربری"
            value={editForm.username}
            onChange={(value) =>
              setEditForm((current) => ({ ...current, username: value }))
            }
            required
          />
          <Field
            label="ایمیل"
            type="email"
            value={editForm.email}
            onChange={(value) =>
              setEditForm((current) => ({ ...current, email: value }))
            }
            required
          />
          {formError && (
            <p className="text-sm text-danger sm:col-span-2" role="alert">
              {formError}
            </p>
          )}
        </form>
      </Modal>
    </section>
  );
}
