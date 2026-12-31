import {
  Activity,
  Building2,
  CalendarDays,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  UserRound,
  UserX,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api, getApiErrorMessage } from "../lib/api";
import { formatPersianDate } from "../utils/persianDate";
import { toFarsiNumber } from "../utils/TofarsiNumber";
import { Button } from "../components/ui/Button";
import {
  APP_CHART_AXIS_TICK,
  APP_CHART_GRID_STROKE,
  appChartTooltipProps,
} from "../lib/rechartsAppTheme";

type TrendPoint = {
  month: string;
  count: number;
};

type RecentCompany = {
  id: string;
  name: string;
  isActive: boolean;
  createdAt: string;
};

type RecentUser = {
  id: string;
  username: string;
  isActive: boolean;
  createdAt: string;
};

type ManagementActivity = {
  id: string;
  action: string;
  createdAt: string;
  company: { id: string; name: string } | null;
  user: { id: string; username: string } | null;
};

type DashboardOverview = {
  generatedAt: string;
  period: {
    recentDays: number;
    trendMonths: number;
  };
  companies: {
    total: number;
    active: number;
    inactive: number;
    createdRecently: number;
    creationTrend: TrendPoint[];
    recent: RecentCompany[];
  };
  users: {
    total: number;
    active: number;
    inactive: number;
    superAdmins: number;
    companyAdmins: number;
    regularUsers: number;
    creationTrend: TrendPoint[];
    recent: RecentUser[];
  };
  latestManagementActivities: ManagementActivity[];
};

type DashboardResponse = {
  success: true;
  message: string;
  data: DashboardOverview;
};

const actionLabels: Record<string, string> = {
  COMPANY_CREATED: "ایجاد شرکت",
  COMPANY_UPDATED: "ویرایش شرکت",
  COMPANY_REACTIVATED: "فعال‌سازی شرکت",
  COMPANY_DEACTIVATED: "غیرفعال‌سازی شرکت",
  COMPANY_ADMIN_CREATED: "ایجاد مدیر شرکت",
  COMPANY_USER_CREATED: "ایجاد کاربر شرکت",
  COMPANY_USER_UPDATED: "ویرایش کاربر شرکت",
};

function StatCard({
  title,
  value,
  detail,
  icon: Icon,
  tone,
}: {
  title: string;
  value: number;
  detail?: string;
  icon: LucideIcon;
  tone: "primary" | "success" | "warning" | "danger" | "info";
}) {
  const toneClasses = {
    primary: "bg-primary-light text-primary",
    success: "bg-success-subtle text-success",
    warning: "bg-warning-subtle text-warning",
    danger: "bg-danger-subtle text-danger",
    info: "bg-info-subtle text-info",
  };

  return (
    <article className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-text-secondary">{title}</p>
          <p className="mt-2 text-2xl font-bold text-text-primary">
            {toFarsiNumber(String(value))}
          </p>
          {detail && (
            <p className="mt-1 text-xs text-text-secondary">{detail}</p>
          )}
        </div>
        <span
          className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${toneClasses[tone]}`}
        >
          <Icon className="size-5" aria-hidden="true" />
        </span>
      </div>
    </article>
  );
}

function EmptyList({ children }: { children: string }) {
  return (
    <p className="rounded-xl bg-background px-4 py-6 text-center text-sm text-text-secondary">
      {children}
    </p>
  );
}

function monthLabel(month: string) {
  const date = new Date(`${month}-01T00:00:00.000Z`);
  return date.toLocaleDateString("fa-IR", {
    month: "short",
    year: "2-digit",
    timeZone: "UTC",
  });
}

export function SuperAdminDashboardPage() {
  const dashboardQuery = useQuery({
    queryKey: ["super-admin", "dashboard", "overview"],
    queryFn: async () =>
      (await api.get<DashboardResponse>("/super-admin/dashboard/overview"))
        .data.data,
  });

  if (dashboardQuery.isLoading) {
    return (
      <section className="space-y-5" dir="rtl" aria-busy="true">
        <div className="h-10 w-56 animate-pulse rounded-lg bg-background" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 10 }, (_, index) => (
            <div
              key={index}
              className="h-28 animate-pulse rounded-2xl border border-border bg-surface"
            />
          ))}
        </div>
      </section>
    );
  }

  if (dashboardQuery.isError || !dashboardQuery.data) {
    return (
      <section
        className="mx-auto max-w-3xl rounded-2xl border border-danger/30 bg-surface p-6 text-center"
        dir="rtl"
      >
        <h1 className="text-lg font-bold text-text-primary">
          داشبورد بارگذاری نشد
        </h1>
        <p className="mt-2 text-sm text-danger" role="alert">
          {getApiErrorMessage(
            dashboardQuery.error,
            "دریافت آمار سامانه انجام نشد.",
          )}
        </p>
        <Button
          type="button"
          onClick={() => void dashboardQuery.refetch()}
          className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-on-status hover:bg-primary-hover"
        >
          <RefreshCw className="size-4" aria-hidden="true" />
          تلاش دوباره
        </Button>
      </section>
    );
  }

  const overview = dashboardQuery.data;
  const companyTrend = overview.companies.creationTrend.map((point) => ({
    ...point,
    label: monthLabel(point.month),
  }));
  const userTrend = overview.users.creationTrend.map((point) => ({
    ...point,
    label: monthLabel(point.month),
  }));

  return (
    <section className="mx-auto max-w-7xl space-y-6 pb-8" dir="rtl">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">مدیریت سامانه</p>
          <h1 className="mt-1 text-2xl font-bold text-text-primary">
            داشبورد Super Admin
          </h1>
          <p className="mt-2 text-sm text-text-secondary">
            نمای کلی شرکت‌ها و حساب‌های کاربری سامانه
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden text-xs text-text-secondary sm:inline">
            به‌روزرسانی: {formatPersianDate(overview.generatedAt)}
          </span>
          <Button
            type="button"
            onClick={() => void dashboardQuery.refetch()}
            disabled={dashboardQuery.isFetching}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-border px-3 text-sm font-medium text-text-primary hover:bg-surface-hover disabled:opacity-50"
          >
            <RefreshCw
              className={`size-4 ${dashboardQuery.isFetching ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            تازه‌سازی
          </Button>
        </div>
      </header>

      <section aria-labelledby="companies-stats-heading" className="space-y-3">
        <h2
          id="companies-stats-heading"
          className="text-base font-bold text-text-primary"
        >
          شرکت‌ها
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="کل شرکت‌ها"
            value={overview.companies.total}
            icon={Building2}
            tone="primary"
          />
          <StatCard
            title="شرکت‌های فعال"
            value={overview.companies.active}
            icon={UserCheck}
            tone="success"
          />
          <StatCard
            title="شرکت‌های غیرفعال"
            value={overview.companies.inactive}
            icon={UserX}
            tone="warning"
          />
          <StatCard
            title="ایجاد در ۳۰ روز اخیر"
            value={overview.companies.createdRecently}
            detail="۳۰ روز گذشته"
            icon={CalendarDays}
            tone="primary"
          />
        </div>
      </section>

      <section aria-labelledby="users-stats-heading" className="space-y-3">
        <h2
          id="users-stats-heading"
          className="text-base font-bold text-text-primary"
        >
          کاربران سامانه
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <StatCard
            title="کل کاربران"
            value={overview.users.total}
            icon={Users}
            tone="primary"
          />
          <StatCard
            title="کاربران فعال"
            value={overview.users.active}
            icon={UserCheck}
            tone="success"
          />
          <StatCard
            title="کاربران غیرفعال"
            value={overview.users.inactive}
            icon={UserX}
            tone="warning"
          />
          <StatCard
            title="Super Admin"
            value={overview.users.superAdmins}
            icon={ShieldCheck}
            tone="primary"
          />
          <StatCard
            title="Company Admin"
            value={overview.users.companyAdmins}
            icon={Building2}
            tone="info"
          />
          <StatCard
            title="کاربران عادی"
            value={overview.users.regularUsers}
            icon={UserRound}
            tone="success"
          />
        </div>
      </section>

      <section
        aria-label="روند ایجاد شرکت و کاربر"
        className="grid gap-4 xl:grid-cols-2"
      >
        <article className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
          <h2 className="font-bold text-text-primary">روند ایجاد شرکت‌ها</h2>
          <p className="mt-1 text-xs text-text-secondary">
            ۱۲ ماه تقویمی اخیر
          </p>
          <div className="mt-4 h-64" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={companyTrend}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={APP_CHART_GRID_STROKE}
                />
                <XAxis dataKey="label" tick={APP_CHART_AXIS_TICK} />
                <YAxis
                  allowDecimals={false}
                  tickFormatter={(value: number) => toFarsiNumber(String(value))}
                  tick={APP_CHART_AXIS_TICK}
                />
                <Tooltip {...appChartTooltipProps} />
                <Area
                  type="monotone"
                  dataKey="count"
                  name="شرکت‌های ایجادشده"
                  stroke="var(--color-primary)"
                  fill="var(--color-primary)"
                  fillOpacity={0.12}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
          <h2 className="font-bold text-text-primary">روند ایجاد کاربران</h2>
          <p className="mt-1 text-xs text-text-secondary">
            ۱۲ ماه تقویمی اخیر
          </p>
          <div className="mt-4 h-64" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={userTrend}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={APP_CHART_GRID_STROKE}
                />
                <XAxis dataKey="label" tick={APP_CHART_AXIS_TICK} />
                <YAxis
                  allowDecimals={false}
                  tickFormatter={(value: number) => toFarsiNumber(String(value))}
                  tick={APP_CHART_AXIS_TICK}
                />
                <Tooltip {...appChartTooltipProps} />
                <Line
                  type="monotone"
                  dataKey="count"
                  name="کاربران ایجادشده"
                  stroke="var(--color-primary)"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </article>
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <article className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="font-bold text-text-primary">آخرین شرکت‌ها</h2>
            <Link
              to="/admin/companies"
              className="text-xs font-semibold text-primary hover:underline"
            >
              مدیریت شرکت‌ها
            </Link>
          </div>
          {overview.companies.recent.length === 0 ? (
            <EmptyList>هنوز شرکتی ثبت نشده است.</EmptyList>
          ) : (
            <ul className="divide-y divide-border">
              {overview.companies.recent.map((company) => (
                <li
                  key={company.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <Building2
                      className="size-4 shrink-0 text-text-secondary"
                      aria-hidden="true"
                    />
                    <span className="truncate text-sm font-medium text-text-primary">
                      {company.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-text-secondary">
                    <span
                      className={
                        company.isActive ? "text-success" : "text-text-secondary"
                      }
                    >
                      {company.isActive ? "فعال" : "غیرفعال"}
                    </span>
                    <time dateTime={company.createdAt}>
                      {formatPersianDate(company.createdAt)}
                    </time>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </article>

        <article className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
          <h2 className="mb-3 font-bold text-text-primary">آخرین کاربران</h2>
          {overview.users.recent.length === 0 ? (
            <EmptyList>هنوز کاربری ثبت نشده است.</EmptyList>
          ) : (
            <ul className="divide-y divide-border">
              {overview.users.recent.map((user) => (
                <li
                  key={user.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <UserRound
                      className="size-4 shrink-0 text-text-secondary"
                      aria-hidden="true"
                    />
                    <span className="truncate text-sm font-medium text-text-primary">
                      {user.username}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-text-secondary">
                    <span className={user.isActive ? "text-success" : ""}>
                      {user.isActive ? "فعال" : "غیرفعال"}
                    </span>
                    <time dateTime={user.createdAt}>
                      {formatPersianDate(user.createdAt)}
                    </time>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </article>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
        <div className="mb-3 flex items-center gap-2">
          <Activity className="size-5 text-primary" aria-hidden="true" />
          <h2 className="font-bold text-text-primary">
            آخرین عملیات مدیریتی
          </h2>
        </div>
        {overview.latestManagementActivities.length === 0 ? (
          <EmptyList>عملیات مدیریتی‌ای برای نمایش وجود ندارد.</EmptyList>
        ) : (
          <ul className="divide-y divide-border">
            {overview.latestManagementActivities.map((activity) => (
              <li
                key={activity.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-text-primary">
                    {actionLabels[activity.action] ?? "عملیات مدیریتی"}
                    {activity.company && ` · ${activity.company.name}`}
                  </p>
                  <p className="mt-1 text-xs text-text-secondary">
                    عامل: {activity.user?.username ?? "نامشخص"}
                  </p>
                </div>
                <time
                  dateTime={activity.createdAt}
                  className="text-xs text-text-secondary"
                >
                  {formatPersianDate(activity.createdAt)}
                </time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}
