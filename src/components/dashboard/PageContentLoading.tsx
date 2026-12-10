import { LoaderCircle } from "lucide-react";

type PageContentLoadingProps = {
  message?: string;
  /** When true, shows placeholder cards like admin page headers */
  showSkeleton?: boolean;
};

export function PageContentLoading({
  message = "در حال بارگذاری صفحه…",
  showSkeleton = true,
}: PageContentLoadingProps) {
  return (
    <div
      className="mx-auto flex w-full max-w-6xl flex-col items-center px-1 py-8 sm:py-12"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <span className="flex size-14 items-center justify-center rounded-2xl bg-primary-light/80 text-primary shadow-sm">
        <LoaderCircle className="size-8 animate-spin" aria-hidden="true" />
      </span>
      <p className="mt-4 text-sm font-semibold text-text-primary">{message}</p>
      <p className="mt-1 text-xs text-text-secondary">لطفاً چند لحظه صبر کنید.</p>

      {showSkeleton ? (
        <div
          className="mt-10 w-full space-y-4 motion-safe:animate-pulse"
          aria-hidden="true"
        >
          <div className="h-28 rounded-2xl border border-border/60 bg-surface" />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="h-36 rounded-2xl border border-border/50 bg-surface/80" />
            <div className="h-36 rounded-2xl border border-border/50 bg-surface/80" />
          </div>
          <div className="h-48 rounded-2xl border border-border/40 bg-background/80" />
        </div>
      ) : null}
    </div>
  );
}