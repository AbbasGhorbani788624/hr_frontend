import { Input } from "../components/ui/Input";
import { Select } from "../components/ui/Select";
import { useState } from "react";
import { Eye, LoaderCircle } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { api, getApiErrorMessage } from "../lib/api";
import { Button } from "../components/ui/Button";
import { Modal } from "../components/ui/Modal";
import { PersianDatePicker } from "../components/ui/PersianDatePicker";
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

type AuditActor = {
  id: string;
  username: string;
  email: string;
  person: { firstName: string; lastName: string } | null;
};

type AuditEvent = {
  id: string;
  userId: string | null;
  actorRole: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  entity: {
    id: string;
    name?: string;
    username?: string;
    email?: string;
    person?: { firstName: string; lastName: string } | null;
  } | null;
  outcome: "SUCCESS" | "FAILURE";
  errorCode: string | null;
  oldValues: unknown;
  newValues: unknown;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  user: AuditActor | null;
  company: { id: string; name: string } | null;
};

type AuditResponse = {
  success: true;
  data: AuditEvent[];
  pagination: Pagination;
};

const actionLabels: Record<string, string> = {
  COMPANY_CREATED: "ایجاد شرکت",
  COMPANY_UPDATED: "ویرایش شرکت",
  COMPANY_DEACTIVATED: "غیرفعال‌سازی شرکت",
  COMPANY_REACTIVATED: "فعال‌سازی شرکت",
  COMPANY_CREATE_FAILED: "شکست در ایجاد شرکت",
  COMPANY_UPDATE_FAILED: "شکست در ویرایش شرکت",
  COMPANY_DEACTIVATION_FAILED: "شکست در غیرفعال‌سازی شرکت",
  COMPANY_REACTIVATION_FAILED: "شکست در فعال‌سازی شرکت",
  COMPANY_ADMIN_CREATED: "ایجاد ادمین شرکت",
  COMPANY_USER_CREATED: "ایجاد کاربر شرکت",
  COMPANY_USER_UPDATED: "ویرایش کاربر شرکت",
  COMPANY_USER_CREATE_FAILED: "شکست در ایجاد کاربر شرکت",
  COMPANY_USER_UPDATE_FAILED: "شکست در ویرایش کاربر شرکت",
  SUPER_ADMIN_USER_CREATED: "ایجاد کاربر سامانه",
  SUPER_ADMIN_USER_CREATE_FAILED: "شکست در ایجاد کاربر سامانه",
  SUPER_ADMIN_USER_UPDATED: "ویرایش کاربر سامانه",
  SUPER_ADMIN_USER_UPDATE_FAILED: "شکست در ویرایش کاربر سامانه",
  SUPER_ADMIN_USER_ACTIVATED: "فعال‌سازی حساب",
  SUPER_ADMIN_USER_DEACTIVATED: "غیرفعال‌سازی حساب",
  SUPER_ADMIN_ROLE_GRANTED: "اعطای نقش Super Admin",
  SUPER_ADMIN_ROLE_REVOKED: "لغو نقش Super Admin",
  SUPER_ADMIN_ROLE_CHANGE_FAILED: "شکست در تغییر نقش Super Admin",
  SUPER_ADMIN_SESSIONS_REVOKED: "ابطال نشست‌های کاربر",
  SUPER_ADMIN_SESSION_REVOKED: "ابطال یک نشست Super Admin",
  SUPER_ADMIN_SESSION_REVOKE_FAILED: "شکست در ابطال نشست Super Admin",
  SUPER_ADMIN_OTHER_SESSIONS_REVOKED: "ابطال نشست‌های دیگر Super Admin",
  SUPER_ADMIN_OTHER_SESSIONS_REVOKE_FAILED:
    "شکست در ابطال نشست‌های دیگر Super Admin",
  SUPER_ADMIN_PASSWORD_CHANGED: "تغییر گذرواژهٔ Super Admin",
  SUPER_ADMIN_PASSWORD_CHANGE_FAILED: "شکست در تغییر گذرواژهٔ Super Admin",
  SUPER_ADMIN_SECURITY_SETTINGS_UPDATED: "تغییر تنظیمات امنیتی",
  SUPER_ADMIN_SETTINGS_UPDATED: "تغییر تنظیمات سامانه",
};

const actionOptions = Object.keys(actionLabels);

function toApiDate(value: string, endOfDay: boolean) {
  if (!value) return undefined;
  const timestamp = new Date(
    `${value}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}`,
  );
  return Number.isNaN(timestamp.getTime())
    ? undefined
    : timestamp.toISOString();
}

function actorName(actor: AuditActor | null) {
  if (!actor) return "عامل نامشخص";
  const name = [actor.person?.firstName, actor.person?.lastName]
    .filter(Boolean)
    .join(" ");
  return name || actor.username;
}

function entityName(event: AuditEvent) {
  if (event.entity?.name) return event.entity.name;
  if (event.entity?.person) {
    const name = [event.entity.person.firstName, event.entity.person.lastName]
      .filter(Boolean)
      .join(" ");
    if (name) return name;
  }
  return event.entity?.username ?? event.entity?.email ?? event.entityId ?? "—";
}

function formatChanges(value: unknown) {
  if (value == null) return "جزئیاتی ثبت نشده است.";
  try {
    return JSON.stringify(value, null, 2) ?? "جزئیاتی ثبت نشده است.";
  } catch {
    return "نمایش جزئیات تغییرات ممکن نیست.";
  }
}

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

export function SuperAdminAuditLogsPage() {
  const [page, setPage] = useState(1);
  const [action, setAction] = useState("");
  const [entityType, setEntityType] = useState("");
  const [outcome, setOutcome] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const {
    draft: actorDraft,
    setDraft: setActorDraft,
    query: actor,
  } = useDebouncedSearch({ onQueryChange: () => setPage(1) });

  const auditQuery = useQuery({
    queryKey: [
      "super-admin",
      "audit-logs",
      page,
      actor,
      action,
      entityType,
      outcome,
      fromDate,
      toDate,
    ],
    queryFn: async () =>
      (
        await api.get<AuditResponse>("/admin/audit-logs", {
          params: {
            page,
            limit: 20,
            ...(actor ? { actor } : {}),
            ...(action ? { action } : {}),
            ...(entityType ? { entityType } : {}),
            ...(outcome ? { outcome } : {}),
            ...(fromDate ? { fromDate: toApiDate(fromDate, false) } : {}),
            ...(toDate ? { toDate: toApiDate(toDate, true) } : {}),
          },
        })
      ).data,
  });

  const detailQuery = useQuery({
    queryKey: ["super-admin", "audit-log", selectedEventId],
    enabled: Boolean(selectedEventId),
    queryFn: async () =>
      (
        await api.get<{ success: true; data: AuditEvent }>(
          `/admin/audit-logs/${encodeURIComponent(selectedEventId!)}`,
        )
      ).data.data,
  });

  const events = auditQuery.data?.data ?? [];
  const pagination = auditQuery.data?.pagination;
  const selectedEvent = detailQuery.data;

  return (
    <section className="mx-auto max-w-7xl space-y-5 pb-8" dir="rtl">
      <header className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <p className="text-sm font-semibold text-primary">مدیریت سامانه</p>
        <h1 className="mt-1 text-xl font-bold text-text-primary">
          گزارش عملیات مدیریتی
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          رویدادهای مدیریتی شرکت‌ها، حساب‌های کاربری و نقش‌های سامانه؛ گزارش‌ها
          فقط خواندنی هستند.
        </p>
      </header>

      <div className="grid gap-3 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-3">
        <Input
          value={actorDraft}
          onChange={(event) => setActorDraft(event.target.value)}
          placeholder="جست‌وجوی عامل با نام، ایمیل یا شناسه"
          aria-label="فیلتر عامل"
          className="h-10 rounded-xl border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
        />
        <Select
          value={action}
          onChange={(event) => {
            setAction(event.target.value);
            setPage(1);
          }}
          aria-label="فیلتر نوع عملیات"
          className="h-10 rounded-xl border border-border bg-surface px-3 text-sm"
        >
          <option value="">همه عملیات‌ها</option>
          {actionOptions.map((option) => (
            <option key={option} value={option}>
              {actionLabels[option]}
            </option>
          ))}
        </Select>
        <Select
          value={entityType}
          onChange={(event) => {
            setEntityType(event.target.value);
            setPage(1);
          }}
          aria-label="فیلتر نوع موجودیت"
          className="h-10 rounded-xl border border-border bg-surface px-3 text-sm"
        >
          <option value="">همه موجودیت‌ها</option>
          <option value="COMPANY">شرکت</option>
          <option value="USER">کاربر</option>
        </Select>
        <Select
          value={outcome}
          onChange={(event) => {
            setOutcome(event.target.value);
            setPage(1);
          }}
          aria-label="فیلتر نتیجه"
          className="h-10 rounded-xl border border-border bg-surface px-3 text-sm"
        >
          <option value="">همه نتایج</option>
          <option value="SUCCESS">موفق</option>
          <option value="FAILURE">ناموفق</option>
        </Select>
        <label className="block space-y-1.5 text-sm text-text-secondary">
          <PersianDatePicker
            value={fromDate}
            onChange={(value) => {
              setFromDate(value);
              setPage(1);
            }}
            className="h-10 rounded-xl border border-border bg-surface px-3 text-sm text-text-primary outline-none focus:border-primary"
            placeholder="انتخاب تاریخ شروع"
          />
        </label>
        <label className="block space-y-1.5 text-sm text-text-secondary">
          <PersianDatePicker
            value={toDate}
            onChange={(value) => {
              setToDate(value);
              setPage(1);
            }}
            className="h-10 rounded-xl border border-border bg-surface px-3 text-sm text-text-primary outline-none focus:border-primary"
            placeholder="انتخاب تاریخ پایان"
          />
        </label>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-surface p-4 shadow-sm">
        {auditQuery.isLoading ? (
          <div className="flex min-h-48 items-center justify-center gap-2 text-sm text-text-secondary">
            <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
            در حال دریافت گزارش عملیات...
          </div>
        ) : auditQuery.isError ? (
          <p
            className="rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger"
            role="alert"
          >
            {getApiErrorMessage(
              auditQuery.error,
              "دریافت گزارش عملیات انجام نشد.",
            )}
          </p>
        ) : (
          <>
            <div className="mb-3 text-sm text-text-secondary">
              تعداد رویدادها: {toFarsiNumber(pagination?.total ?? 0)}
            </div>
            <table className={dataTableClassName}>
              <thead>
                <tr>
                  <th className={dataTableHeadCellClassName}>عامل</th>
                  <th className={dataTableHeadCellClassName}>عملیات</th>
                  <th className={dataTableHeadCellClassName}>موجودیت</th>
                  <th className={dataTableHeadCellClassName}>زمان</th>
                  <th className={dataTableHeadCellClassName}>نتیجه</th>
                  <th className={dataTableHeadCellClassName}>جزئیات</th>
                </tr>
              </thead>
              <tbody>
                {events.map((event) => (
                  <tr key={event.id}>
                    <td className={dataTableBodyCellClassName}>
                      <div>{actorName(event.user)}</div>
                      <div className="text-xs text-text-secondary">
                        {event.actorRole ?? "نقش ثبت نشده"}
                      </div>
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      {actionLabels[event.action] ?? event.action}
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      <div>
                        {event.entityType === "COMPANY"
                          ? "شرکت"
                          : event.entityType === "USER"
                            ? "کاربر"
                            : event.entityType}
                      </div>
                      <div className="text-xs text-text-secondary">
                        {entityName(event)}
                      </div>
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      {formatPersianDate(event.createdAt)}
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      <span
                        className={
                          event.outcome === "SUCCESS"
                            ? "font-medium text-success"
                            : "font-medium text-danger"
                        }
                      >
                        {event.outcome === "SUCCESS" ? "موفق" : "ناموفق"}
                      </span>
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      <div className={tableActionsClassName}>
                        <Button
                          type="button"
                          onClick={() => setSelectedEventId(event.id)}
                          aria-label={`جزئیات رویداد ${event.id}`}
                          title="مشاهده جزئیات"
                          className={rowActionIconButtonClassName}
                        >
                          <Eye className="size-4" aria-hidden="true" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {events.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className={`${dataTableBodyCellClassName} py-12 text-center text-text-secondary`}
                    >
                      رویدادی با این فیلترها پیدا نشد.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            <PageControls pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </div>

      <Modal
        isOpen={Boolean(selectedEventId)}
        title="جزئیات رویداد مدیریتی"
        onClose={() => setSelectedEventId(null)}
        size="lg"
      >
        {detailQuery.isLoading ? (
          <div className="flex min-h-40 items-center justify-center gap-2 text-sm text-text-secondary">
            <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
            در حال دریافت جزئیات...
          </div>
        ) : detailQuery.isError || !selectedEvent ? (
          <p className="text-sm text-danger" role="alert">
            {getApiErrorMessage(
              detailQuery.error,
              "دریافت جزئیات رویداد انجام نشد.",
            )}
          </p>
        ) : (
          <div className="space-y-4 text-sm">
            <dl className="grid gap-3 rounded-xl bg-background p-4 sm:grid-cols-2">
              <div>
                <dt className="text-text-secondary">عامل</dt>
                <dd className="mt-1 font-medium">
                  {actorName(selectedEvent.user)}
                </dd>
              </div>
              <div>
                <dt className="text-text-secondary">نقش عامل</dt>
                <dd className="mt-1 font-medium">
                  {selectedEvent.actorRole ?? "ثبت نشده"}
                </dd>
              </div>
              <div>
                <dt className="text-text-secondary">عملیات</dt>
                <dd className="mt-1 font-medium">
                  {actionLabels[selectedEvent.action] ?? selectedEvent.action}
                </dd>
              </div>
              <div>
                <dt className="text-text-secondary">موجودیت</dt>
                <dd className="mt-1 font-medium">
                  {selectedEvent.entityType} · {entityName(selectedEvent)}
                </dd>
              </div>
              <div>
                <dt className="text-text-secondary">زمان</dt>
                <dd className="mt-1 font-medium">
                  {formatPersianDate(selectedEvent.createdAt)}
                </dd>
              </div>
              <div>
                <dt className="text-text-secondary">نتیجه</dt>
                <dd
                  className={`mt-1 font-medium ${
                    selectedEvent.outcome === "SUCCESS"
                      ? "text-success"
                      : "text-danger"
                  }`}
                >
                  {selectedEvent.outcome === "SUCCESS" ? "موفق" : "ناموفق"}
                  {selectedEvent.errorCode
                    ? ` · ${selectedEvent.errorCode}`
                    : ""}
                </dd>
              </div>
              <div>
                <dt className="text-text-secondary">IP</dt>
                <dd className="mt-1 font-medium">
                  {selectedEvent.ipAddress ?? "ثبت نشده"}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-text-secondary">User-Agent</dt>
                <dd className="mt-1 break-all font-medium">
                  {selectedEvent.userAgent ?? "ثبت نشده"}
                </dd>
              </div>
            </dl>
            <section>
              <h2 className="mb-2 font-bold text-text-primary">مقادیر پیشین</h2>
              <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-xl border border-border bg-background p-3 text-xs leading-6">
                {formatChanges(selectedEvent.oldValues)}
              </pre>
            </section>
            <section>
              <h2 className="mb-2 font-bold text-text-primary">مقادیر جدید</h2>
              <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-xl border border-border bg-background p-3 text-xs leading-6">
                {formatChanges(selectedEvent.newValues)}
              </pre>
            </section>
          </div>
        )}
      </Modal>
    </section>
  );
}
