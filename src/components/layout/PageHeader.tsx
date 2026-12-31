import type { ReactNode } from "react";

export type PageHeaderVariant = "default" | "compact";

type PageHeaderProps = {
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  variant?: PageHeaderVariant;
};

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  variant = "default",
}: PageHeaderProps) {
  const isCompact = variant === "compact";

  return (
    <header
      className={`rounded-2xl border border-border bg-surface shadow-sm ${
        isCompact ? "p-4" : "p-5 sm:p-6"
      }`}
    >
      <div
        className={`flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between ${
          isCompact ? "gap-3" : ""
        }`}
      >
        <div className="min-w-0">
          {eyebrow ? (
            <p className="text-xs font-semibold text-primary">{eyebrow}</p>
          ) : null}
          <h1
            className={`font-bold text-text-primary ${
              eyebrow ? "mt-1" : ""
            } ${isCompact ? "text-lg" : "text-xl"}`}
          >
            {title}
          </h1>
          {description ? (
            <div
              className={`text-sm leading-6 text-text-secondary ${
                isCompact ? "mt-1" : "mt-2"
              }`}
            >
              {description}
            </div>
          ) : null}
        </div>
        {actions ? (
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {actions}
          </div>
        ) : null}
      </div>
    </header>
  );
}