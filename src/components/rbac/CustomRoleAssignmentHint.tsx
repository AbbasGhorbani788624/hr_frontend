import { Link } from "react-router";
import { UserCog } from "lucide-react";

export function CustomRoleAssignmentHint() {
  return (
    <section
      className="rounded-2xl border border-border bg-surface p-4 sm:p-5"
      aria-labelledby="custom-role-assignment-hint"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex gap-3">
          <UserCog className="size-5 shrink-0 text-primary" aria-hidden="true" />
          <div>
            <h2
              id="custom-role-assignment-hint"
              className="text-sm font-bold text-text-primary"
            >
              تخصیص نقش به کاربران
            </h2>
            <p className="mt-2 text-sm leading-6 text-text-secondary">
              پس از تعریف مجوزها، نقش سفارشی را به حساب کاربر در همان شرکت
              اختصاص دهید. در این نسخه، تخصیص از مسیر مدیریت سامانه (Super
              Admin) یا تیم عملیات انجام می‌شود؛ فهرست کارکنان برای بررسی هویت
              کاربران مفید است.
            </p>
          </div>
        </div>
        <Link
          to="/people"
          className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl border border-primary/30 px-4 text-sm font-semibold text-primary hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          فهرست کارکنان
        </Link>
      </div>
    </section>
  );
}