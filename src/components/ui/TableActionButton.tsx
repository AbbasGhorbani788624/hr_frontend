import type { ButtonHTMLAttributes } from "react";
import type { LucideIcon } from "lucide-react";
import { ActionTooltip, type ActionTooltipTone } from "./ActionTooltip";
import { Button } from "./Button";

const actionToneClassName: Record<ActionTooltipTone, string> = {
  neutral:
    "border-border bg-background text-text-secondary hover:border-border hover:bg-background hover:text-text-primary",
  primary:
    "border-primary/40 bg-primary/5 text-primary hover:border-primary hover:bg-primary/10 hover:text-primary",
  danger:
    "border-danger/40 bg-danger/5 text-danger hover:border-danger hover:bg-danger hover:text-text-primary",
  success:
    "border-success/40 bg-success/5 text-success hover:border-success hover:bg-success hover:text-text-primary",
  warning:
    "border-warning/40 bg-warning/5 text-warning hover:border-warning hover:bg-warning hover:text-text-primary",
};

type TableActionButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "aria-label" | "children" | "type" | "title"
> & {
  icon: LucideIcon;
  label: string;
  tone?: ActionTooltipTone;
};

export function TableActionButton({
  icon: Icon,
  label,
  tone = "neutral",
  className = "",
  ...buttonProps
}: TableActionButtonProps) {
  return (
    <ActionTooltip label={label} tone={tone}>
      <Button
        type="button"
        aria-label={label}
        className={`inline-flex size-10 shrink-0 items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-40 ${actionToneClassName[tone]} ${className}`}
        {...buttonProps}
      >
        <Icon className="size-4" aria-hidden="true" />
      </Button>
    </ActionTooltip>
  );
}
