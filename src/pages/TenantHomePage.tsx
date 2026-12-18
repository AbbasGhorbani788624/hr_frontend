import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Circle, LoaderCircle } from "lucide-react";
import { Link } from "react-router";
import { CompanyAdminPage } from "../components/company/CompanyAdminPage";
import { useCompany } from "../company/CompanyContext";
import { api } from "../lib/api";
import { toFarsiNumber } from "../utils/TofarsiNumber";

type SetupStep = {
  id: string;
  title: string;
  description: string;
  to: string;
  done: boolean;
  loading?: boolean;
};

export function TenantHomePage() {
  const { companyId, companyName } = useCompany();

  const statsQuery = useQuery({
    queryKey: ["tenant-home", companyId, "stats"],
    enabled: Boolean(companyId),
    queryFn: async () => {
      const [departments, employees] = await Promise.all([
        api.get<{
          success: true;
          data: { items: unknown[]; total?: number };
        }>(`/companies/${encodeURIComponent(companyId)}/departments`, {
          params: { page: 1, pageSize: 1, status: "ACTIVE" },
        }),
        api.get<{
          success: true;
          pagination: { total: number };
        }>(`/companies/${encodeURIComponent(companyId)}/employees`, {
          params: { page: 1, limit: 1 },
        }),
      ]);

      const departmentTotal =
        departments.data.data?.total ??
        departments.data.data?.items?.length ??
        0;
      const employeeTotal = employees.data.pagination?.total ?? 0;

      return { departmentTotal, employeeTotal };
    },
  });

  const loading = statsQuery.isLoading;
  const stats = statsQuery.data;
  const hasStructure = Boolean(stats && stats.departmentTotal > 0);
  const hasPeople = Boolean(stats && stats.employeeTotal > 0);

  const steps: SetupStep[] = [
    {
      id: "structure",
      title: "ساختار سازمانی",
      description: "واحدها، پست‌ها و مشاغل را تعریف کنید.",
      to: "/structure",
      done: hasStructure,
      loading,
    },
    {
      id: "people",
      title: "کارکنان",
      description: "پروفایل کارکنان را تکمیل و به ساختار وصل کنید.",
      to: "/people",
      done: hasPeople,
      loading,
    },
    {
      id: "expectations",
      title: "عملکرد و شایستگی",
      description: "انتظارات و شایستگی‌های مؤثر را تنظیم کنید.",
      to: "/expectations",
      done: hasStructure,
      loading,
    },
    {
      id: "evaluation",
      title: "ارزیابی",
      description: "قالب‌ها و دورهٔ ارزیابی را از همین بخش راه‌اندازی کنید.",
      to: "/evaluation",
      done: false,
      loading: false,
    },
  ];

  return (
    <CompanyAdminPage
      title="مرکز راه‌اندازی"
      subtitle={`راه‌اندازی و سلامت tenant — ${companyName || "شرکت جاری"}`}
      guide="از چک‌لیست زیر شروع کنید؛ هر مرحله به مرحلهٔ بعد وابسته است."
    >
      <div className="space-y-4">
        {statsQuery.isError ? (
          <p
            className="rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm text-text-secondary"
            role="alert"
          >
            بارگذاری آمار tenant ممکن نشد؛ می‌توانید از منو به بخش‌ها بروید.
          </p>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2">
          <KpiCard
            label="واحد فعال"
            value={
              loading
                ? "…"
                : toFarsiNumber(String(stats?.departmentTotal ?? 0))
            }
            loading={loading}
          />
          <KpiCard
            label="کارمند ثبت‌شده"
            value={
              loading
                ? "…"
                : toFarsiNumber(String(stats?.employeeTotal ?? 0))
            }
            loading={loading}
          />
        </div>

        <section aria-labelledby="setup-checklist-heading">
          <h2
            id="setup-checklist-heading"
            className="text-sm font-semibold text-text-primary"
          >
            چک‌لیست راه‌اندازی
          </h2>
          <ul className="mt-3 space-y-2">
            {steps.map((step) => (
              <li key={step.id}>
                <Link
                  to={step.to}
                  className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4 transition-colors hover:border-primary/40 hover:bg-primary-light/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <span className="mt-0.5 shrink-0 text-primary">
                    {step.loading ? (
                      <LoaderCircle
                        className="size-5 animate-spin"
                        aria-hidden="true"
                      />
                    ) : step.done ? (
                      <CheckCircle2
                        className="size-5 text-success"
                        aria-hidden="true"
                      />
                    ) : (
                      <Circle className="size-5" aria-hidden="true" />
                    )}
                  </span>
                  <span className="min-w-0 text-right">
                    <span className="block text-sm font-semibold text-text-primary">
                      {step.title}
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-text-secondary">
                      {step.description}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </CompanyAdminPage>
  );
}

function KpiCard({
  label,
  value,
  loading,
}: {
  label: string;
  value: string;
  loading: boolean;
}) {
  return (
    <div
      className="rounded-xl border border-border bg-surface p-4"
      aria-busy={loading}
    >
      <p className="text-xs font-medium text-text-secondary">{label}</p>
      <p className="mt-1 text-2xl font-bold text-text-primary">{value}</p>
    </div>
  );
}