import type { ReactNode } from "react";
import axios from "axios";
import { Link } from "react-router";
import { LoaderCircle } from "lucide-react";
import { getApiErrorMessage } from "../../lib/api";
import { useOrgStructureVersionWorkflowCapabilities } from "../../hooks/useOrgStructureVersionWorkflowCapabilities";

export function RequireOrgStructureVersionRead({
  companyId,
  children,
}: {
  companyId: string;
  children: ReactNode;
}) {
  const accessQuery = useOrgStructureVersionWorkflowCapabilities(companyId);

  if (accessQuery.isLoading) {
    return (
      <div className="flex items-center gap-2 p-8 text-sm text-text-secondary">
        <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
        در حال بررسی مجوز دسترسی…
      </div>
    );
  }

  if (accessQuery.isError) {
    const status = axios.isAxiosError(accessQuery.error)
      ? accessQuery.error.response?.status
      : undefined;

    if (status === 403) {
      return (
        <section
          className="mx-auto max-w-lg rounded-2xl border border-warning/40 bg-surface p-6 shadow-sm"
          role="alert"
          dir="rtl"
        >
          <h2 className="text-lg font-bold text-text-primary">
            مجوز مشاهده نسخه‌های ساختار را ندارید
          </h2>
          <p className="mt-2 text-sm leading-6 text-text-secondary">
            دسترسی مشاهده با همان مجوزهای خواندن واحدهای سازمانی (
            <code className="text-xs">departments.read</code>
            ) یا نقش مدیر شرکت در سمت سرور کنترل می‌شود.
          </p>
          <Link
            to="/profile"
            className="mt-4 inline-flex text-sm font-semibold text-primary hover:underline"
          >
            بازگشت به پروفایل
          </Link>
        </section>
      );
    }

    return (
      <p className="rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger">
        {getApiErrorMessage(accessQuery.error, "بررسی مجوز دسترسی ناموفق بود.")}
      </p>
    );
  }

  return children;
}