import type { ButtonHTMLAttributes } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement>;

const buttonBaseClassName =
  " flex items-center justify-center gap-1.5 whitespace-nowrap";

export function Button({ className = "", ...props }: ButtonProps) {
  return (
    <button
      className={
        className ? `${buttonBaseClassName} ${className}` : buttonBaseClassName
      }
      {...props}
    />
  );
}
