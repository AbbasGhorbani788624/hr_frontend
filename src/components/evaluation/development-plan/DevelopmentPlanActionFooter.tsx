import { forwardRef } from "react";

type FooterProps = {
  title: string;
  description: string;
  buttonLabel: string;
  busy?: boolean;
  disabled?: boolean;
  onAction: () => void;
  variant?: "request-readiness" | "generate";
};

export const DevelopmentPlanActionFooter = forwardRef<HTMLElement, FooterProps>(
  function DevelopmentPlanActionFooter(
    {
      title,
      description,
      buttonLabel,
      busy,
      disabled,
      onAction,
      variant = "request-readiness",
    },
    ref,
  ) {
    return (
      <section
        ref={ref}
        aria-labelledby="dev-plan-next-action-title"
        className={`rounded-xl border-t-2 border-primary/30 bg-surface/90 p-4 sm:p-5 ${
          variant === "generate" ? "border-t-warning/40" : ""
        }`}
      >
        <h2
          id="dev-plan-next-action-title"
          className="text-base font-bold text-text-primary"
        >
          {title}
        </h2>
        <p className="mt-2 text-sm leading-7 text-text-secondary">{description}</p>
        <button
          type="button"
          disabled={disabled || busy}
          onClick={onAction}
          className="mt-4 w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50 sm:w-auto"
        >
          {busy ? "در حال پردازش…" : buttonLabel}
        </button>
      </section>
    );
  },
);

export function DevelopmentPlanStickyActionBar({
  buttonLabel,
  busy,
  disabled,
  onAction,
  visible,
}: {
  buttonLabel: string;
  busy?: boolean;
  disabled?: boolean;
  onAction: () => void;
  visible: boolean;
}) {
  if (!visible) {
    return null;
  }
  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 border-t border-border/80 bg-background/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(0,0,0,0.35)] backdrop-blur-sm sm:hidden"
      role="presentation"
    >
      <button
        type="button"
        disabled={disabled || busy}
        onClick={onAction}
        className="pointer-events-auto w-full rounded-xl bg-primary px-4 py-3 text-sm font-bold text-white disabled:opacity-50"
      >
        {busy ? "در حال پردازش…" : buttonLabel}
      </button>
    </div>
  );
}

export function DevelopmentPlanDesktopStickyActionBar({
  buttonLabel,
  busy,
  disabled,
  onAction,
  visible,
}: {
  buttonLabel: string;
  busy?: boolean;
  disabled?: boolean;
  onAction: () => void;
  visible: boolean;
}) {
  if (!visible) {
    return null;
  }
  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 hidden border-t border-border/80 bg-background/95 py-2 backdrop-blur-sm sm:block"
      role="presentation"
    >
      <div className="pointer-events-auto mx-auto flex max-w-5xl items-center justify-between gap-4 px-4">
        <p className="text-sm text-text-secondary">آماده ورود به مرحله تدوین اقدامات هستید؟</p>
        <button
          type="button"
          disabled={disabled || busy}
          onClick={onAction}
          className="shrink-0 rounded-xl bg-primary px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
        >
          {busy ? "در حال پردازش…" : buttonLabel}
        </button>
      </div>
    </div>
  );
}