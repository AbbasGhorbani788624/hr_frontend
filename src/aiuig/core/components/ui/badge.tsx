import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../utils/cn";

const badgeVariants = cva("gui-badge", {
  variants: {
    variant: {
      default: "gui-badge-default",
      secondary: "gui-badge-secondary",
      outline: "gui-badge-outline",
      success: "gui-badge-success",
      error: "gui-badge-error",
      warning: "gui-badge-warning",
    },
  },
  defaultVariants: {
    variant: "default",
  },
});

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
