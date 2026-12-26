import { Select } from "../ui/Select";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { useCompany } from "../../company/CompanyContext";
import { PageHeader } from "../layout/PageHeader";

type CompanyAdminPageProps = {
  title: string;
  subtitle: string;
  children: ReactNode;
  /** Short helper shown under subtitle — what user should do here */
  guide?: string;
  /** Primary actions beside company switcher (e.g. create button) */
  headerActions?: ReactNode;
  /** بدون سربرگ صفحه؛ محتوا از بالا شروع می‌شود */
  hidePageHeader?: boolean;
  /** سربرگ فشرده‌تر با padding کمتر */
  compactHeader?: boolean;
};

export function CompanyAdminPage({
  title,
  subtitle,
  children,
  guide,
  headerActions,
  hidePageHeader = false,
  compactHeader = false,
}: CompanyAdminPageProps) {
  const {
    adminCompanies,
    companyId,
    isCompanyAdmin,
    setCompanyId,
  } = useCompany();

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



  const companySwitcher =
    adminCompanies.length > 1 ? (
      <label className="block max-w-sm text-xs font-semibold text-text-secondary">
        شرکت جاری
        <Select
          value={companyId}
          onChange={(event) => setCompanyId(event.currentTarget.value)}
          className="mt-2 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm font-normal text-text-primary"
        >
          <option value="">انتخاب شرکت…</option>
          {adminCompanies.map((company) => (
            <option key={company.companyId} value={company.companyId}>
              {company.companyName}
            </option>
          ))}
        </Select>
      </label>
    ) : null;

  const headerSlot =
    headerActions || companySwitcher ? (
      <div className="flex flex-col items-stretch gap-3 sm:items-end">
        {headerActions ? (
          <div className="flex flex-wrap justify-end gap-2">{headerActions}</div>
        ) : null}
        {companySwitcher}
      </div>
    ) : null;

  return (
    <PageShell
      className={`mx-auto max-w-6xl pb-8 ${hidePageHeader || compactHeader ? "space-y-3" : "space-y-5"}`}
      dir="rtl"
    >
      {hidePageHeader ? (
        headerSlot ? (
          <div className="flex flex-wrap items-end justify-end gap-3">{headerSlot}</div>
        ) : null
      ) : (
        <PageHeader
          eyebrow=""
          title={title}
          description={subtitle}
          actions={headerSlot}
          variant={compactHeader ? "compact" : "default"}
        />
      )}
      {guide ? (
        <p className="rounded-xl border border-primary/20 bg-primary-light/30 px-3 py-2 text-xs leading-6 text-text-primary">
          {guide}
        </p>
      ) : null}
      {adminCompanies.length > 1 && !companyId ? (
        <p
          className="rounded-xl border border-warning/30 bg-warning/5 p-4 text-sm text-text-secondary"
          role="status"
        >
          برای مشاهده و مدیریت اطلاعات، ابتدا شرکت جاری را انتخاب کنید.
        </p>
      ) : (
        children
      )}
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