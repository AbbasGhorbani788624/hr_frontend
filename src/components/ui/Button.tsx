import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";

const buttonVariants = cva(
  "flex items-center justify-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring/35",
  {
    variants: {
      variant: {
        default: "",
        primary:
          "h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-on-status hover:bg-primary-hover active:bg-primary-active disabled:cursor-not-allowed disabled:opacity-50",
        secondary:
          "h-10 rounded-xl border border-border bg-surface px-4 text-sm font-medium text-text-secondary hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-50",
        ghost:
          "rounded-lg text-primary hover:bg-primary-light disabled:cursor-not-allowed disabled:opacity-50",
        danger:
          "h-10 rounded-xl bg-danger px-4 text-sm font-semibold text-on-status hover:bg-danger/90 active:bg-danger/80 disabled:cursor-not-allowed disabled:opacity-50",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "title"> &
  VariantProps<typeof buttonVariants>;

export function Button({
  className = "",
  variant,
  ...props
}: ButtonProps) {
  return (
    <button
      className={buttonVariants({ variant, className })}
      {...props}
    />
  );
}