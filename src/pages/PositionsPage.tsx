import { useAuth } from "../auth/auth-context";
import { PositionsManagementSection } from "../components/positions/PositionsManagementSection";

export function PositionsPage() {
  const { user } = useAuth();

  if (!user) {
    return null;
  }

  const adminCompanyIds = [
    ...new Set(
      user.companyRoles
        .filter((assignment) => assignment.role.code === "COMPANY_ADMIN")
        .map((assignment) => assignment.companyId),
    ),
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-8" dir="rtl">
      <header className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <p className="text-sm font-semibold text-primary">
          مدیریت ساختار سازمانی
        </p>
        <h1 className="mt-1 text-xl font-bold text-text-primary">
          پست‌های سازمانی
        </h1>
        <p className="mt-2 text-sm leading-6 text-text-secondary">
          پست‌های شرکت و شایستگی‌های موردنیاز هر پست را مدیریت کنید.
        </p>
      </header>

      {adminCompanyIds.length === 0 ? (
        <div
          className="rounded-2xl border border-danger/30 bg-surface p-6"
          role="alert"
        >
          <h2 className="text-lg font-bold text-text-primary">
            دسترسی مجاز نیست
          </h2>
          <p className="mt-2 text-sm leading-6 text-text-secondary">
            مدیریت پست‌های سازمانی فقط برای مدیر شرکت در دسترس است.
          </p>
        </div>
      ) : adminCompanyIds.length > 1 ? (
        <div
          className="rounded-2xl border border-warning/30 bg-surface p-6"
          role="alert"
        >
          <h2 className="text-lg font-bold text-text-primary">
            شرکت جاری مشخص نیست
          </h2>
          <p className="mt-2 text-sm leading-6 text-text-secondary">
            API پست‌ها شرکت را از نشست کاربر تشخیص می‌دهد و برای مدیرانی که به
            چند شرکت دسترسی دارند پاسخ ۴۰۹ می‌دهد. برای استفاده از این بخش،
            Backend باید امکان تعیین شرکت جاری را فراهم کند.
          </p>
        </div>
      ) : (
        <PositionsManagementSection companyId={adminCompanyIds[0]} />
      )}
    </div>
  );
}
