export function DevelopmentPlanLoadingSkeleton() {
  return (
    <div className="space-y-5 animate-pulse" role="status" aria-label="در حال بارگذاری">
      <div className="h-10 w-2/3 max-w-md rounded-lg bg-surface" />
      <div className="h-24 rounded-xl bg-surface/80" />
      <div className="h-36 rounded-xl bg-primary/10" />
      <div className="space-y-3">
        <div className="h-20 rounded-xl bg-surface/60" />
        <div className="h-20 rounded-xl bg-surface/60" />
      </div>
      <p className="text-sm text-text-secondary">در حال بارگذاری برنامه توسعه…</p>
    </div>
  );
}

export function DevelopmentPlanGeneratingBanner({
  phase,
}: {
  phase: "narrative" | "actions";
}) {
  return (
    <div
      className="rounded-xl border border-primary/25 bg-primary/5 px-4 py-3"
      role="status"
    >
      <p className="text-sm font-semibold text-text-primary">
        {phase === "narrative"
          ? "در حال تهیه پیش‌نویس تحلیل"
          : "در حال تولید اقدامات اجرایی"}
      </p>
      <p className="mt-1 text-sm leading-7 text-text-secondary">
        هوش مصنوعی در حال پردازش است؛ این صفحه هر چند ثانیه به‌روز می‌شود.
      </p>
    </div>
  );
}