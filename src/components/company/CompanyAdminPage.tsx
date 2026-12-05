import type { ReactNode } from "react";
import { Link } from "react-router";
import { useCompany } from "../../company/CompanyContext";

type CompanyAdminPageProps = {
  title: string;
  subtitle: string;
  children: ReactNode;
  /** Short helper shown under subtitle — what user should do here */
  guide?: string;
};

export function CompanyAdminPage({
  title,
  subtitle,
  children,
  guide,
}: CompanyAdminPageProps) {
  const { adminCompanies, isCompanyAdmin } = useCompany();

  if (!isCompanyAdmin) {
    return (
      <PageShell className="mx-auto max-w-3xl pb-8" dir="rtl">
        <Alert title="دسترسی مجاز نیست" />
      </PageShell>
    );
  }

  if (adminCompanies.length === 0) {
    return (
      <PageShell className="mx-auto max-w-3xl pb-8" dir="rtl">
        <Alert title="نقش مدیر شرکت برای شما ثبت نشده است." />
      </PageShell>
    );
  }



  return (
    <PageShell className="mx-auto max-w-6xl space-y-5 pb-8" dir="rtl">
      <header className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <p className="text-sm font-semibold text-primary">مدیریت شرکت</p>
        <h1 className="mt-1 text-xl font-bold text-text-primary">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-text-secondary">{subtitle}</p>
        {guide ? (
          <p className="mt-3 rounded-xl border border-primary/20 bg-primary-light/30 px-3 py-2 text-xs leading-6 text-text-primary">
            {guide}
          </p>
        ) : null}
      </header>
      {children}
    </PageShell>
  );
}

function PageShell({
  className,
  children,
  dir,
}: {
  className: string;
  children: ReactNode;
  dir?: "rtl";
}) {
  return (
    <div className={className} dir={dir}>
      {children}
    </div>
  );
}

function Alert({ title }: { title: string }) {
  return (
    <div
      className="rounded-2xl border border-warning/40 bg-surface p-6 shadow-sm"
      role="alert"
    >
      <h2 className="text-lg font-bold text-text-primary">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-text-secondary">
        اگر فکر می‌کنید این پیام اشتباه است، با مدیر سامانه تماس بگیرید.
      </p>
      <Link
        to="/"
        className="mt-4 inline-flex text-sm font-semibold text-primary hover:underline"
      >
        بازگشت به داشبورد
      </Link>
    </div>
  );
}