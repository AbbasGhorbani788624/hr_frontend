import { Loader2 } from "lucide-react";

export function LoadingIndicator({
  mockMode = false,
}: {
  mockMode?: boolean;
}) {
  return (
    <div
      className="flex items-center gap-2 text-sm text-muted-foreground"
      role="status"
      aria-live="polite"
    >
      <Loader2 className="size-4 animate-spin" />
      {mockMode ? "در حال آماده‌سازی پاسخ آزمایشی…" : "در حال دریافت پاسخ…"}
    </div>
  );
}
