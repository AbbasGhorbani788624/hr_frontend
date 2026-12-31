import { Shield } from "lucide-react";

/** نوار کوچک تمایز پیش‌نویس از ساختار عملیاتی — مناسب sticky */
export function DraftEnvironmentBar({ sticky = false }: { sticky?: boolean }) {
  return (
    <div
      role="status"
      className={`flex items-center gap-2 border-b border-primary/20 bg-background/95 px-4 py-2 text-xs text-text-secondary backdrop-blur-sm ${
        sticky ? "sticky top-0 z-10" : ""
      }`}
    >
      <Shield className="size-3.5 shrink-0 text-primary" aria-hidden />
      <span>
        <span className="font-semibold text-text-primary">پیش‌نویس</span>
        <span className="text-text-secondary"> — ساختار عملیاتی شرکت تا زمان عملیاتی‌سازی تغییر نمی‌کند.</span>
      </span>
    </div>
  );
}