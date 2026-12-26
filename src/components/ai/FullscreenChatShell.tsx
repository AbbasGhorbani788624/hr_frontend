import { LoaderCircle, X } from "lucide-react";
import { useId, type ReactNode } from "react";
import { Button } from "../ui/Button";

type FullscreenChatShellProps = {
  title: string;
  description?: string;
  onClose: () => void;
  statusSlot?: ReactNode;
  toolbarSlot?: ReactNode;
  children: ReactNode;
  isProcessing?: boolean;
  /** تم دستیار ارزیابی: پس‌زمینهٔ موجی و دکمه بستن شناور */
  appearance?: "default" | "evaluation";
};

export function FullscreenChatShell({
  title,
  description,
  onClose,
  statusSlot,
  toolbarSlot,
  children,
  isProcessing = false,
  appearance = "default",
}: FullscreenChatShellProps) {
  const titleId = useId();
  const evaluation = appearance === "evaluation";

  if (evaluation) {
    return (
      <div className="evaluation-immersive-chat__content flex h-full min-h-0 flex-1 flex-col">
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border/50 bg-surface/70 px-4 py-2.5 backdrop-blur-md sm:px-6">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1
                id={titleId}
                className="truncate text-sm font-bold text-text-primary sm:text-base"
              >
                {title}
              </h1>
              {isProcessing ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                  <LoaderCircle
                    className="size-3.5 animate-spin"
                    aria-hidden="true"
                  />
                  در حال پردازش…
                </span>
              ) : null}
            </div>
            {description ? (
              <p className="mt-0.5 line-clamp-2 text-[11px] leading-5 text-text-secondary sm:text-xs">
                {description}
              </p>
            ) : null}
            {statusSlot ? <div className="mt-1">{statusSlot}</div> : null}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {toolbarSlot}
            <Button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 min-w-9 items-center justify-center gap-1.5 rounded-xl border border-border bg-surface px-2.5 text-xs font-semibold text-text-secondary hover:bg-background sm:px-3"
              aria-label="بستن گفتگو و بازگشت"
            >
              <X className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">بستن</span>
            </Button>
          </div>
        </header>
        <main className="flex min-h-0 flex-1 flex-col">
          <div className="flex h-full min-h-0 w-full flex-1 flex-col px-2 pb-[max(0.25rem,env(safe-area-inset-bottom))] sm:px-4">
            {children}
          </div>
        </main>
      </div>
    );
  }

  return (
    <>
      <header className="flex shrink-0 items-start justify-between gap-3 border-b border-border bg-surface/95 px-4 py-3 backdrop-blur-sm sm:px-6">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 id={titleId} className="text-base font-bold text-text-primary">
              {title}
            </h1>
            {isProcessing ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                <LoaderCircle
                  className="size-3.5 animate-spin"
                  aria-hidden="true"
                />
                در حال پردازش…
              </span>
            ) : null}
          </div>
          {description ? (
            <p className="mt-1 max-w-2xl text-xs leading-6 text-text-secondary">
              {description}
            </p>
          ) : null}
          {statusSlot ? <div className="mt-2">{statusSlot}</div> : null}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {toolbarSlot}
          <Button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 min-w-10 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-3 text-sm font-semibold text-text-secondary hover:bg-background"
            aria-label="بستن دستیار و بازگشت"
          >
            <X className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">بازگشت</span>
          </Button>
        </div>
      </header>
      <main className="flex min-h-0 flex-1 flex-col">
        <div className="mx-auto flex h-full w-full max-w-4xl min-h-0 flex-1 flex-col px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:px-5 sm:pt-4">
          {children}
        </div>
      </main>
    </>
  );
}