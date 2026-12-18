import type { ComponentProps } from "react";
import type { LucideIcon } from "lucide-react";
import { Link } from "react-router";
import { ActionTooltip, type ActionTooltipTone } from "./ActionTooltip";

const actionToneClassName: Record<ActionTooltipTone, string> = {
  neutral:
    "border-border bg-background text-text-secondary hover:border-text-secondary hover:bg-text-secondary hover:text-white",
  primary:
    "border-primary/40 bg-primary-light/20 text-primary hover:border-primary hover:bg-primary hover:text-white",
  danger:
    "border-danger/40 bg-danger/5 text-danger hover:border-danger hover:bg-danger hover:text-text-primary",
  success:
    "border-success/40 bg-success/5 text-success hover:border-success hover:bg-success hover:text-text-primary",
  warning:
    "border-warning/40 bg-warning/5 text-warning hover:border-warning hover:bg-warning hover:text-text-primary",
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
        className={`inline-flex size-10 shrink-0 items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${actionToneClassName[tone]} ${className}`}
        {...linkProps}
      >
        <Icon className="size-4" aria-hidden="true" />
      </Link>
    </ActionTooltip>
  );
}
