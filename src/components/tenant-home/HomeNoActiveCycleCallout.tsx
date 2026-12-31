import { Link } from "react-router";
import { CalendarRange, ChevronLeft } from "lucide-react";

export function HomeNoActiveCycleCallout() {
  return (
    <div
      className="flex flex-col gap-3 rounded-xl bg-primary-light/15 px-3 py-3 ring-1 ring-primary/25 sm:flex-row sm:items-center sm:justify-between sm:px-4"
      role="status"
    >
      <div className="flex min-w-0 items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-light text-primary">
          <CalendarRange className="size-4" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-text-primary">
            در حال حاضر دوره ارزیابی فعالی ندارید
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-text-secondary">
            برای مشاهده شاخص‌های عملکرد و گزارش وضعیت ارزیابی مدیران، ابتدا یک دوره ارزیابی
            ایجاد و فعال کنید.
          </p>
        </div>
      </div>
      <Link
        to="/evaluation"
        className="inline-flex h-9 shrink-0 items-center justify-center gap-1 self-start rounded-lg bg-primary px-4 text-xs font-semibold text-on-status hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:self-center"
      >
        مدیریت دوره‌های ارزیابی
        <ChevronLeft className="size-3.5" aria-hidden />
      </Link>
    </div>
  );
}