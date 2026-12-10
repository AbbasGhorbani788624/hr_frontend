import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../utils/cn";

const buttonVariants = cva("gui-button", {
  variants: {
    variant: {
      default: "gui-button-primary",
      destructive: "gui-button-destructive",
      outline: "gui-button-outline",
      secondary: "gui-button-secondary",
      ghost: "gui-button-ghost",
      link: "gui-button-link",
    },
    size: {
      default: "gui-button-md",
      sm: "gui-button-sm",
      lg: "gui-button-lg",
      icon: "gui-button-icon",
    },
  },
  defaultVariants: {
    variant: "default",
    size: "default",
  },
});

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
