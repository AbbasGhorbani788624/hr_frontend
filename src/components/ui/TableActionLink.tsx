import type { ComponentProps } from "react";
import type { LucideIcon } from "lucide-react";
import { Link } from "react-router";
import { ActionTooltip, type ActionTooltipTone } from "./ActionTooltip";

const actionToneClassName: Record<ActionTooltipTone, string> = {
  neutral:
    "border-border bg-input text-text-secondary hover:border-border-strong hover:bg-surface-hover hover:text-text-primary",
  primary:
    "border-primary/40 bg-primary-light/20 text-primary hover:border-primary hover:bg-primary hover:text-on-status",
  danger:
    "border-danger/40 bg-danger-subtle text-danger hover:border-danger hover:bg-danger hover:text-on-status",
  success:
    "border-success/40 bg-success-subtle text-success hover:border-success hover:bg-success hover:text-on-status",
  warning:
    "border-warning/40 bg-warning-subtle text-warning hover:border-warning hover:bg-warning hover:text-on-status",
};

type TableActionLinkProps = Omit<
  ComponentProps<typeof Link>,
  "children" | "aria-label"
> & {
  icon: LucideIcon;
  label: string;
  tone?: ActionTooltipTone;
};

export function TableActionLink({
  icon: Icon,
  label,
  tone = "neutral",
  className = "",
  ...linkProps
}: TableActionLinkProps) {
  return (
    <ActionTooltip label={label} tone={tone}>
      <Link
        aria-label={label}
        className={`inline-flex size-10 shrink-0 items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring/35 ${actionToneClassName[tone]} ${className}`}
        {...linkProps}
      >
        <Icon className="size-4" aria-hidden="true" />
      </Link>
    </ActionTooltip>
  );
}
